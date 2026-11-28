'use client';

import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { fetchServerStats, readLocalStats, trackEvent } from '../../lib/analytics';
import { fontFallbackMs, loadCardFont, pretendardCardFont, systemCardFont } from '../../lib/card-font';
import { recommendColors } from '../../lib/colors/extract';
import { savePng, saveSlidesZip } from '../../lib/export/png';
import { loadImage, type LocalImage } from '../../lib/load-image';
import type { SampleImages } from '../../lib/render/renderCard';
import { initialState, studioReducer, type StudioImage, type StudioMode, type StudioState } from '../../lib/state';
import { CanvasPreview } from './CanvasPreview';
import { ControlPanel } from './ControlPanel';
import { ExportBar } from './ExportBar';
import { FeedbackDrawer } from './FeedbackDrawer';
import { PresetSelector } from './PresetSelector';
import { UploadDropzone } from './UploadDropzone';

function useLocalImage() {
  const [current, setCurrent] = useState<LocalImage | null>(null);
  const [busy, setBusy] = useState(false);
  const request = useRef(0);

  useEffect(() => () => { request.current++; }, []);
  useEffect(() => () => current?.dispose(), [current]);

  const open = useCallback(async (file: File, report: (message: string) => void) => {
    const operation = ++request.current;
    setBusy(true);
    report('');
    try {
      const next = await loadImage(file);
      if (operation === request.current) setCurrent(next);
      else next.dispose();
    } catch (error) {
      if (operation === request.current) report(error instanceof Error ? error.message : '이미지를 열 수 없어요.');
    } finally {
      if (operation === request.current) setBusy(false);
    }
  }, []);

  function reset() {
    request.current++;
    setCurrent(null);
    setBusy(false);
  }

  return { current, busy, open, reset };
}

function useKeyedLocalImages() {
  const [map, setMap] = useState<Record<string, LocalImage | null>>({});
  const mapRef = useRef(map);
  mapRef.current = map;

  useEffect(() => () => {
    Object.values(mapRef.current).forEach((img) => img?.dispose());
  }, []);

  const openFor = useCallback(async (key: string, file: File, report: (msg: string) => void) => {
    report('');
    try {
      const next = await loadImage(file);
      setMap((prev) => {
        prev[key]?.dispose();
        return { ...prev, [key]: next };
      });
    } catch (error) {
      report(error instanceof Error ? error.message : '이미지를 열 수 없어요.');
    }
  }, []);

  const resetFor = useCallback((key: string) => {
    setMap((prev) => {
      prev[key]?.dispose();
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }, []);

  return { map, openFor, resetFor };
}

export function StudioShell({ sampleUrl = '/samples/kr-dashboard.png' }: { sampleUrl?: string }) {
  const [state, dispatch] = useReducer(studioReducer, initialState);
  const [samples, setSamples] = useState<SampleImages>({ dashboard: null, before: null, after: null });
  const [fontStatus, setFontStatus] = useState<'loading' | 'fallback' | 'ready'>('loading');
  const fontFamily = fontStatus === 'ready' ? pretendardCardFont : systemCardFont;
  const [guides, setGuides] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [exportCount, setExportCount] = useState(0);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [showPostExportNudge, setShowPostExportNudge] = useState(false);

  const { current: image, busy: opening, open: openImage, reset: resetImage } = useLocalImage();
  const { current: beforeImage, busy: openingBefore, open: openBefore, reset: resetBefore } = useLocalImage();
  const { current: afterImage, busy: openingAfter, open: openAfter, reset: resetAfter } = useLocalImage();
  const { current: backdrop, busy: openingBackdrop, open: openBackdrop } = useLocalImage();
  const { map: sectionImages, openFor: openSectionImage } = useKeyedLocalImages();
  const { map: slideImages, openFor: openSlideImage, resetFor: resetSlideImage } = useKeyedLocalImages();

  useEffect(() => {
    const local = readLocalStats();
    setExportCount(local.totalExports);
    void fetchServerStats().then((server) => {
      if (server && server.totalExports > local.totalExports) {
        setExportCount(server.totalExports);
      }
    });
  }, []);

  useEffect(() => {
    let active = true;
    const loadOne = (src: string, key: keyof SampleImages) => {
      const img = new Image();
      img.onload = () => {
        if (active) setSamples((prev) => ({ ...prev, [key]: img }));
      };
      img.onerror = () => {
        if (active && key === 'dashboard') {
          setMessage('예제 이미지를 불러오지 못했어요. 직접 스크린샷을 올릴 수 있어요.');
        }
      };
      img.src = src;
    };
    loadOne(sampleUrl, 'dashboard');
    loadOne('/samples/kr-before.png', 'before');
    loadOne('/samples/kr-after.png', 'after');
    return () => { active = false; };
  }, [sampleUrl]);

  useEffect(() => {
    let mounted = true;
    const timeout = window.setTimeout(() => setFontStatus('fallback'), fontFallbackMs);
    void loadCardFont()
      .then(
        () => { if (mounted) setFontStatus('ready'); },
        () => { if (mounted) setFontStatus('fallback'); },
      )
      .finally(() => window.clearTimeout(timeout));
    return () => {
      mounted = false;
      window.clearTimeout(timeout);
    };
  }, []);

  const activeSlide = state.slides[state.activeSlideIndex];

  useEffect(() => {
    function handlePaste(event: ClipboardEvent) {
      const items = event.clipboardData?.items;
      if (!items) return;
      const file = Array.from(items).find((item) => item.kind === 'file' && item.type.startsWith('image/'))?.getAsFile();
      if (!file) return;
      event.preventDefault();
      if (state.mode === 'slides' && activeSlide) {
        void openSlideImage(activeSlide.id, file, setMessage);
      } else if (state.mode === 'compare') {
        if (!beforeImage) void openBefore(file, setMessage);
        else void openAfter(file, setMessage);
      } else {
        void openImage(file, setMessage);
      }
    }
    document.addEventListener('paste', handlePaste);
    return () => document.removeEventListener('paste', handlePaste);
  }, [state.mode, activeSlide, beforeImage, openImage, openBefore, openAfter, openSlideImage]);

  const activePrimaryImage: StudioImage | null =
    state.mode === 'slides' && activeSlide
      ? slideImages[activeSlide.id] ??
        (samples[activeSlide.sampleKey]
          ? {
              source: samples[activeSlide.sampleKey]!,
              width: samples[activeSlide.sampleKey]!.naturalWidth,
              height: samples[activeSlide.sampleKey]!.naturalHeight,
              name: '',
            }
          : null)
      : image ??
        (samples.dashboard
          ? {
              source: samples.dashboard,
              width: samples.dashboard.naturalWidth,
              height: samples.dashboard.naturalHeight,
              name: '',
            }
          : null);

  const recommendations = useMemo(() => recommendColors(activePrimaryImage), [activePrimaryImage]);
  const ready = Boolean(samples.dashboard || image || beforeImage || afterImage) && !opening && !openingBefore && !openingAfter && !openingBackdrop;

  function handleModeChange(mode: StudioMode) {
    dispatch({ type: 'setMode', mode });
    void trackEvent('mode_change', { mode });
  }

  function handlePresetChange(presetId: StudioState['presetId']) {
    dispatch({ type: 'selectPreset', presetId });
    void trackEvent('preset_change', { presetId });
  }

  async function handleSavePng() {
    if (!ready || saving) return;
    setSaving(true);
    setMessage('');
    try {
      await savePng(state, samples, {
        image,
        beforeImage,
        afterImage,
        sectionImages,
        slideImages,
        backdrop,
        recommendations,
        fontFamily,
      });
      const stats = await trackEvent('png_export', {
        presetId: state.presetId,
        mode: state.mode,
        detailLayout: state.detailLayout,
      });
      setExportCount((prev) => Math.max(prev + 1, stats.totalExports));
      setMessage('PNG 다운로드를 시작했습니다.');
      setShowPostExportNudge(true);
    } catch {
      setMessage('PNG를 만들지 못했어요. 다시 시도해 주세요.');
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveZip() {
    if (!ready || saving) return;
    setSaving(true);
    setMessage('');
    try {
      await saveSlidesZip(state, samples, {
        image,
        beforeImage,
        afterImage,
        sectionImages,
        slideImages,
        backdrop,
        recommendations,
        fontFamily,
      });
      const stats = await trackEvent('zip_export', {
        presetId: state.presetId,
        slideCount: state.slides.length,
      });
      setExportCount((prev) => Math.max(prev + 1, stats.totalExports));
      setMessage(`${state.slides.length}장 카드뉴스 ZIP 다운로드를 시작했습니다.`);
      setShowPostExportNudge(true);
    } catch {
      setMessage('ZIP 파일을 만들지 못했어요. 다시 시도해 주세요.');
    } finally {
      setSaving(false);
    }
  }

  const sectionImageNames = useMemo(() => {
    const out: Record<string, string | undefined> = {};
    for (const [k, v] of Object.entries(sectionImages)) out[k] = v?.name;
    return out;
  }, [sectionImages]);

  return (
    <div className="studio">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="wordmark"><span className="brand-icon" aria-hidden="true" />스냅카드</div>
          <ExportBar
            mode={state.mode}
            slideCount={state.slides.length}
            ready={ready}
            saving={saving}
            exportCount={exportCount}
            onSavePng={handleSavePng}
            onSaveZip={handleSaveZip}
            onOpenFeedback={() => setFeedbackOpen(true)}
          />
        </div>
      </header>
      <main className="workspace">
        <div className="intro">
          <h1>한국 셀러 · 개발자를 위한 스크린샷 스튜디오</h1>
          <p>크몽·스마트스토어 자동 높이 상세컷부터 2~4장 카드뉴스 ZIP, 전/후 비교까지 브라우저에서 바로 만드세요.</p>
        </div>

        {showPostExportNudge && (
          <div className="nudge-banner" role="status">
            <span>방금 만든 카드, 아쉬운 점이나 꼭 필요한 기능이 있었나요?</span>
            <div className="nudge-actions">
              <button type="button" className="mini-btn accent" onClick={() => setFeedbackOpen(true)}>
                10초 비공개 피드백
              </button>
              <button type="button" className="mini-btn" onClick={() => setShowPostExportNudge(false)}>
                닫기
              </button>
            </div>
          </div>
        )}

        <div className="editor">
          <div className="preview-column">
            {state.mode === 'compare' ? (
              <div className="compare-uploads">
                <UploadDropzone
                  name={beforeImage?.name ? `Before: ${beforeImage.name}` : undefined}
                  busy={openingBefore}
                  onUpload={(file) => void openBefore(file, setMessage)}
                  onReset={() => { resetBefore(); setMessage(''); }}
                />
                <UploadDropzone
                  name={afterImage?.name ? `After: ${afterImage.name}` : undefined}
                  busy={openingAfter}
                  onUpload={(file) => void openAfter(file, setMessage)}
                  onReset={() => { resetAfter(); setMessage(''); }}
                />
              </div>
            ) : state.mode === 'slides' && activeSlide ? (
              <UploadDropzone
                name={slideImages[activeSlide.id]?.name ? `슬라이드 ${state.activeSlideIndex + 1}: ${slideImages[activeSlide.id]!.name}` : undefined}
                busy={opening}
                onUpload={(file) => void openSlideImage(activeSlide.id, file, setMessage)}
                onReset={() => { resetSlideImage(activeSlide.id); setMessage(''); }}
              />
            ) : (
              <UploadDropzone
                name={image?.name}
                busy={opening}
                onUpload={(file) => void openImage(file, setMessage)}
                onReset={() => { resetImage(); setMessage(''); }}
              />
            )}

            <p className="status" role="status">{openingBackdrop ? '배경 이미지를 여는 중…' : message}</p>
            <CanvasPreview
              state={state}
              samples={samples}
              image={image}
              beforeImage={beforeImage}
              afterImage={afterImage}
              sectionImages={sectionImages}
              slideImages={slideImages}
              backdrop={backdrop}
              recommendations={recommendations}
              fontFamily={fontFamily}
              usingFallback={fontStatus === 'fallback'}
              guides={guides}
              onSelectSlide={(index) => dispatch({ type: 'selectSlide', index })}
              onAddSlide={() => dispatch({ type: 'addSlide' })}
              onRemoveSlide={(index) => dispatch({ type: 'removeSlide', index })}
            />
          </div>
          <div className="settings-column">
            <PresetSelector
              state={state}
              dispatch={dispatch}
              onModeChange={handleModeChange}
              onPresetChange={handlePresetChange}
              sectionImageNames={sectionImageNames}
              onUploadSectionImage={(id, file) => void openSectionImage(id, file, setMessage)}
            />
            <ControlPanel
              state={state}
              dispatch={dispatch}
              recommendations={recommendations}
              backdropName={backdrop?.name}
              onBackdrop={(file) => void openBackdrop(file, setMessage)}
              guides={guides}
              onGuides={setGuides}
            />
          </div>
        </div>
      </main>

      <FeedbackDrawer
        open={feedbackOpen}
        onClose={() => setFeedbackOpen(false)}
        context={{
          presetId: state.presetId,
          mode: state.mode,
          detailLayout: state.detailLayout,
          totalExports: exportCount,
        }}
        onSubmitted={() => setShowPostExportNudge(false)}
      />
    </div>
  );
}
