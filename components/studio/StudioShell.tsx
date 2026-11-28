'use client';

import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { readLocalStats, trackEvent } from '../../lib/analytics';
import { fontFallbackMs, loadCardFont, pretendardCardFont, systemCardFont } from '../../lib/card-font';
import { recommendColors } from '../../lib/colors/extract';
import { copyPng, savePng, saveSlidesZip } from '../../lib/export/png';
import { loadImage, type LocalImage } from '../../lib/load-image';
import type { SampleImages } from '../../lib/render/renderCard';
import { initialState, studioReducer, type StudioAction, type StudioImage, type StudioMode, type StudioState } from '../../lib/state';
import { CanvasPreview } from './CanvasPreview';
import { ControlPanel } from './ControlPanel';
import { ExportBar } from './ExportBar';
import { FeedbackDrawer } from './FeedbackDrawer';
import { PresetSelector } from './PresetSelector';
import { UploadDropzone } from './UploadDropzone';
import { ImageMarks } from './ImageMarks';
import { imageDraft, readDraft, saveDraft } from '../../lib/draft';
import { applySharedStyle, exportStyle, templates } from '../../lib/styles';

function useEditorImages() {
  const [map, setMap] = useState<Record<string, LocalImage | null>>({});
  const [pending, setPending] = useState<Record<string, boolean>>({});
  const current = useRef<Record<string, LocalImage | null>>({});
  const requests = useRef<Record<string, number>>({});
  const nextRequest = useRef(0);

  useEffect(() => () => {
    requests.current = {};
    Object.values(current.current).forEach(item => item?.dispose());
    current.current = {};
  }, []);

  const open = useCallback(async (key: string, file: File, report: (message: string) => void, prepared = false) => {
    const request = ++nextRequest.current;
    requests.current[key] = request;
    setPending(previous => ({ ...previous, [key]: true }));
    try {
      const next = await loadImage(file, prepared);
      if (requests.current[key] !== request) {
        next.dispose();
        return false;
      }
      current.current[key]?.dispose();
      current.current = { ...current.current, [key]: next };
      setMap(current.current);
      return true;
    } catch (error) {
      if (requests.current[key] === request) report(error instanceof Error ? error.message : '이미지를 열 수 없어요.');
      return false;
    } finally {
      if (requests.current[key] === request) setPending(previous => ({ ...previous, [key]: false }));
    }
  }, []);

  function clear(key: string) {
    requests.current[key] = ++nextRequest.current;
    current.current[key]?.dispose();
    const next = { ...current.current };
    delete next[key];
    current.current = next;
    setMap(next);
    setPending(previous => ({ ...previous, [key]: false }));
  }
  return { map, pending, open, clear };
}

export function StudioShell({ sampleUrl = '/samples/kr-dashboard.png' }: { sampleUrl?: string }) {
  const [history, updateHistory] = useReducer((prev: { past: StudioState[]; state: StudioState; future: StudioState[] }, action: StudioAction | { type: 'undo' | 'redo' }) => {
    if (action.type === 'undo' || action.type === 'redo') {
      const undo = action.type === 'undo';
      const stack = undo ? prev.past : prev.future;
      const state = stack.at(-1);
      if (!state) return prev;
      return undo
        ? { past: stack.slice(0, -1), state, future: [...prev.future, prev.state] }
        : { past: [...prev.past, prev.state], state, future: stack.slice(0, -1) };
    }
    const state = studioReducer(prev.state, action as StudioAction);
    if (state === prev.state) return prev;
    // 이미지 파일은 독립적으로 유지하며, 예제에서 실제 작업으로 전환한 뒤 예제 복사를 되살리지 않습니다.
    if (action.type === 'replace' || action.type === 'personal') return { past: [], state, future: [] };
    return { past: [...prev.past.slice(-39), prev.state], state, future: [] };
  }, { past: [], state: initialState, future: [] });
  const { state } = history;
  const dispatch = updateHistory;
  const [hydrated, setHydrated] = useState(false);
  const [rememberImages, setRememberImages] = useState(false);
  const rememberImagesRef = useRef(false);
  const draftQueue = useRef<Promise<unknown>>(Promise.resolve());
  const [markKey, setMarkKey] = useState<string | null>(null);
  const fileDraft = useRef<Record<string, File>>({});
  const exportLock = useRef(false);
  const header = useRef<HTMLElement>(null);
  const studio = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!header.current) return;
    const observer = new ResizeObserver(([entry]) => studio.current?.style.setProperty('--bar-height', entry.target.getBoundingClientRect().height + 'px'));
    observer.observe(header.current);
    return () => observer.disconnect();
  }, []);
  const [samples, setSamples] = useState<SampleImages>({ dashboard: null, before: null, after: null });
  const [fontStatus, setFontStatus] = useState<'loading' | 'fallback' | 'ready'>('loading');
  const fontFamily = fontStatus === 'ready' ? pretendardCardFont : systemCardFont;
  const [guides, setGuides] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [exportCount, setExportCount] = useState(0);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [showPostExportNudge, setShowPostExportNudge] = useState(false);

  const { map, pending, open, clear } = useEditorImages();
  const image = map.main ?? null;
  const beforeImage = map.before ?? null;
  const afterImage = map.after ?? null;
  const backdrop = map.backdrop ?? null;
  const logo = map.logo ?? null;
  const sectionImages = map;
  const slideImages = map;

  const persistFiles = useCallback(() => {
    const write = draftQueue.current.catch(() => {}).then(() => {
      const snapshot = { ...fileDraft.current };
      return imageDraft('readwrite', store => rememberImagesRef.current
        ? store.put(snapshot, 'draft')
        : store.delete('draft'));
    });
    draftQueue.current = write;
    void write.catch(() => setMessage('이 기기의 이미지 보관 설정을 적용하지 못했어요.'));
  }, []);

  const openSlot = useCallback(async (key: string, file: File, prepared = false) => {
    if (exportLock.current) return;
    setMessage('');
    if (await open(key, file, setMessage, prepared)) {
      fileDraft.current[key] = file;
      if (key !== 'backdrop' && key !== 'logo') dispatch({ type: 'personal' });
      if (rememberImagesRef.current) persistFiles();
    }
  }, [open, persistFiles]);

  function clearSlot(key: string) {
    if (exportLock.current) return;
    clear(key);
    delete fileDraft.current[key];
    if (rememberImagesRef.current) persistFiles();
  }

  useEffect(() => {
    const draft = applySharedStyle(readDraft());
    updateHistory({ type: 'replace', value: draft });
    setExportCount(readLocalStats().totalExports);
    let remember = false;
    try { remember = localStorage.getItem('snapcard-remember-images') === 'yes'; } catch { /* 선택 사항 */ }
    rememberImagesRef.current = remember;
    setRememberImages(remember);
    let active = true;
    const restored = remember ? imageDraft('readonly', store => store.get('draft')) : Promise.resolve(null);
    void restored.then(async saved => {
      if (!active || !saved) return;
      const files = saved as Record<string, File>;
      await Promise.all(Object.entries(files).map(async ([key, file]) => {
        if (await open(key, file, setMessage, true) && active) fileDraft.current[key] = file;
      }));
    }).catch(() => setMessage('이 기기의 이미지 초안을 불러오지 못했어요.')).finally(() => {
      if (active) setHydrated(true);
    });
    return () => { active = false; };
  }, [open]);
  useEffect(() => { if (hydrated) saveDraft(state); }, [state, hydrated]);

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
        void openSlot(activeSlide.id, file);
      } else if (state.mode === 'compare') {
        if (!beforeImage) void openSlot('before', file);
        else void openSlot('after', file);
      } else if (state.presetId === 'detail' && state.detailLayout === 'multi') {
        const section = state.detailSections.find(item => !map[item.id]) ?? state.detailSections[0];
        if (section) void openSlot(section.id, file);
      } else {
        void openSlot('main', file);
      }
    }
    document.addEventListener('paste', handlePaste);
    return () => document.removeEventListener('paste', handlePaste);
  }, [state.mode, state.presetId, state.detailLayout, state.detailSections, map, activeSlide, beforeImage, openSlot]);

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
  const detailMulti = state.mode === 'single' && state.presetId === 'detail' && state.detailLayout === 'multi';
  const keys = state.mode === 'slides' ? state.slides.map(slide => slide.id)
    : state.mode === 'compare' ? ['before', 'after']
    : detailMulti ? state.detailSections.map(section => section.id) : ['main'];
  const missing = state.personal ? keys.filter(key => !map[key]) : [];
  const busy = [...keys, 'backdrop', 'logo'].some(key => pending[key]);
  const ready = hydrated && !busy && !markKey && missing.length === 0 && Boolean(samples.dashboard || state.personal);
  const singleReady = state.mode === 'slides' && state.personal ? hydrated && !busy && !markKey && Boolean(activeSlide && map[activeSlide.id]) : ready;
  const markableKeys = state.mode === 'slides' ? (activeSlide ? [activeSlide.id] : []) : keys;
  const exportImages = { image, beforeImage, afterImage, sectionImages, slideImages, backdrop, logo, recommendations, fontFamily };

  function handleModeChange(mode: StudioMode) {
    dispatch({ type: 'setMode', mode });
    void trackEvent('mode_change', { mode });
  }

  function handlePresetChange(presetId: StudioState['presetId']) {
    dispatch({ type: 'selectPreset', presetId });
    void trackEvent('preset_change', { presetId });
  }

  async function runExport(kind: 'png' | 'zip' | 'copy') {
    if (!(kind === 'zip' ? ready : singleReady) || exportLock.current) return;
    exportLock.current = true;
    setSaving(true);
    setMessage('');
    try {
      if (kind === 'copy') await copyPng(state, samples, exportImages);
      else if (kind === 'zip') await saveSlidesZip(state, samples, exportImages);
      else await savePng(state, samples, exportImages);
      const info = { presetId: state.presetId, mode: state.mode, format: kind };
      const stats = await trackEvent(state.personal ? 'user_export' : 'sample_export', info);
      setExportCount(stats.totalExports);
      setMessage(kind === 'copy' ? '이미지를 클립보드에 복사했어요.' : '다운로드를 시작했어요.');
      setShowPostExportNudge(true);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '내보내기에 실패했어요. 다시 시도해 주세요.');
    } finally {
      exportLock.current = false;
      setSaving(false);
    }
  }

  const sectionImageNames = useMemo(() => {
    const out: Record<string, string | undefined> = {};
    for (const [k, v] of Object.entries(sectionImages)) out[k] = v?.name;
    return out;
  }, [sectionImages]);

  return (
    <div className="studio" ref={studio}>
      <header className="topbar" ref={header}>
        <div className="topbar-inner">
          <div className="wordmark"><span className="brand-icon" aria-hidden="true" />스냅카드</div>
          <ExportBar
            mode={state.mode}
            slideCount={state.slides.length}
            ready={ready}
            singleReady={singleReady}
            onCopy={() => void runExport('copy')}
            saving={saving}
            exportCount={exportCount}
            onSavePng={() => void runExport('png')}
            onSaveZip={() => void runExport('zip')}
            onOpenFeedback={() => setFeedbackOpen(true)}
          />
        </div>
      </header>
      <main className="workspace" inert={!hydrated}>
        <div className="intro">
          <h1>미리캔버스 없이 10초 컷 · 로그인·워터마크 없는 크몽·스레드 카드</h1>
          <p>스크린샷을 올리고 제목과 규격을 고른 뒤 저장하세요.</p>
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
            <div className="upload-area">
            {state.mode === 'compare' ? (
              <div className="compare-uploads">
                <UploadDropzone
                  name={beforeImage?.name ? `Before: ${beforeImage.name}` : undefined}
                  label="개선 전 스크린샷"
                  busy={Boolean(pending.before)}
                  onUpload={(file) => void openSlot('before', file)}
                  onReset={() => { clearSlot('before'); setMessage(''); }}
                />
                <UploadDropzone
                  name={afterImage?.name ? `After: ${afterImage.name}` : undefined}
                  label="개선 후 스크린샷"
                  busy={Boolean(pending.after)}
                  onUpload={(file) => void openSlot('after', file)}
                  onReset={() => { clearSlot('after'); setMessage(''); }}
                />
              </div>
            ) : state.mode === 'slides' && activeSlide ? (
              <UploadDropzone
                name={slideImages[activeSlide.id]?.name ? `슬라이드 ${state.activeSlideIndex + 1}: ${slideImages[activeSlide.id]!.name}` : undefined}
                busy={Boolean(pending[activeSlide.id])}
                onUpload={(file) => void openSlot(activeSlide.id, file)}
                onReset={() => { clearSlot(activeSlide.id); setMessage(''); }}
              />
            ) : detailMulti ? <p>상세페이지 섹션마다 스크린샷을 선택하세요.</p> : (
              <UploadDropzone
                name={image?.name}
                busy={Boolean(pending.main)}
                onUpload={(file) => void openSlot('main', file)}
                onReset={() => { clearSlot('main'); setMessage(''); }}
              />
            )}

            <p className="status" role="status">{!hydrated ? '작업을 불러오는 중…' : busy ? '이미지를 여는 중…' : message || (missing.length ? '예제 이미지가 남아 있어요. 저장할 이미지로 교체해 주세요.' : state.personal ? '' : '지금은 예제입니다. 내 스크린샷으로 바꿀 수 있어요.')}</p>
            </div>
            <CanvasPreview
              state={state}
              samples={samples}
              image={image}
              beforeImage={beforeImage}
              afterImage={afterImage}
              sectionImages={sectionImages}
              slideImages={slideImages}
              backdrop={backdrop}
              logo={logo}
              recommendations={recommendations}
              fontFamily={fontFamily}
              usingFallback={fontStatus === 'fallback'}
              guides={guides}
              onSelectSlide={(index) => dispatch({ type: 'selectSlide', index })}
              onAddSlide={() => dispatch({ type: 'addSlide' })}
              onRemoveSlide={(index) => { if (exportLock.current) return; dispatch({ type: 'removeSlide', index }); }}
            />
          </div>
          <div className="settings-column">
            <section className="quick-edit" aria-label="제목 편집">
              <label>제목
                <input maxLength={100} value={state.mode === 'slides' ? activeSlide?.headline.replaceAll('\n', ' ') ?? '' : state.copy.headline.replaceAll('\n', ' ')}
                  onChange={event => dispatch(state.mode === 'slides'
                    ? { type: 'updateActiveSlide', patch: { headline: event.target.value } }
                    : { type: 'copy', patch: { headline: event.target.value } })} />
              </label>
              <button type="button" disabled={!history.past.length} onClick={() => dispatch({ type: 'undo' })}>되돌리기</button>
              <button type="button" disabled={!history.future.length} onClick={() => dispatch({ type: 'redo' })}>다시 실행</button>
              {markableKeys.map((key, index) => map[key] && <button key={key} type="button" onClick={() => setMarkKey(key)}>
                {markableKeys.length > 1 ? (index + 1) + '번 이미지 ' : ''}가리기·강조
              </button>)}
            </section>
            {markKey && map[markKey] && <ImageMarks key={markKey} image={map[markKey]!}
              onClose={() => setMarkKey(null)}
              onSave={file => { setMarkKey(null); void openSlot(markKey, file, true); }} />}

            <PresetSelector
              state={state}
              dispatch={dispatch}
              onModeChange={handleModeChange}
              onPresetChange={handlePresetChange}
              sectionImageNames={sectionImageNames}
              onUploadSectionImage={(id, file) => void openSlot(id, file)}
            />
            <details className="advanced-edit"><summary>배경 · 프레임 · 효과 · 브랜드</summary>
            <ControlPanel
              state={state}
              dispatch={dispatch}
              recommendations={recommendations}
              backdropName={backdrop?.name}
              onBackdrop={(file) => void openSlot('backdrop', file)}
              guides={guides}
              onGuides={setGuides}
            />
            <div className="quick-edit">
              <fieldset><legend>스타일 템플릿</legend>
                {templates.map(template => <button key={template.name} type="button" onClick={() => dispatch({
                  type: 'applyStyle', presetId: template.preset, colors: [...template.colors],
                })}>{template.name}</button>)}
              </fieldset>
              <label>브랜드 색 <input type="color" value={state.background.colors[0]} onChange={event => dispatch({
                type: 'background', patch: { kind: 'solid', colors: [event.target.value, ...state.background.colors.slice(1)] },
              })} /></label>
              <label>로고 이미지 <input type="file" accept="image/png,image/jpeg,image/webp" onChange={event => {
                const file = event.target.files?.[0];
                if (file) void openSlot('logo', file);
                event.target.value = '';
              }} /></label>
              {logo && <button type="button" onClick={() => clearSlot('logo')}>로고 제거</button>}
              <label><input type="checkbox" checked={state.watermark} onChange={event => dispatch({ type: 'watermark', enabled: event.target.checked })} /> 스냅카드 워터마크</label>
              <label><input type="checkbox" checked={rememberImages} onChange={event => {
                const checked = event.target.checked;
                rememberImagesRef.current = checked;
                setRememberImages(checked);
                try { localStorage.setItem('snapcard-remember-images', checked ? 'yes' : 'no'); } catch { /* 세션 내에서만 설정 유지 */ }
                persistFiles();
              }} /> 이 기기에 이미지와 로고도 저장</label>
              <button type="button" onClick={() => {
                if (!navigator.clipboard?.writeText) { setMessage('이 브라우저는 링크 복사를 지원하지 않아요.'); return; }
                void navigator.clipboard.writeText(exportStyle(state)).then(
                  () => setMessage('스타일 링크를 복사했어요. 이미지와 문구는 포함되지 않아요.'),
                  () => setMessage('스타일 링크를 복사할 수 없어요.'),
                );
              }}>스타일 링크 복사</button>
            </div>
            </details>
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
