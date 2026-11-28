'use client';

import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { fontFallbackMs, loadCardFont, pretendardCardFont, systemCardFont } from '../../lib/card-font';
import { recommendColors } from '../../lib/colors/extract';
import { savePng } from '../../lib/export/png';
import { loadImage, type LocalImage } from '../../lib/load-image';
import { initialState, studioReducer } from '../../lib/state';
import { CanvasPreview } from './CanvasPreview';
import { ControlPanel } from './ControlPanel';
import { ExportBar } from './ExportBar';
import { PresetSelector } from './PresetSelector';
import { UploadDropzone } from './UploadDropzone';

function useLocalImage() {
  const [current,setCurrent] = useState<LocalImage|null>(null);
  const [busy,setBusy] = useState(false);
  const request = useRef(0);

  useEffect(()=>()=>{ request.current++; },[]);
  useEffect(()=>()=>current?.dispose(),[current]);

  const open = useCallback(async (file: File, report: (message: string)=>void) => {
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
  },[]);

  function reset() {
    request.current++;
    setCurrent(null);
    setBusy(false);
  }

  return { current,busy,open,reset };
}

export function StudioShell({ sampleUrl = '/samples/daybook.png' }: { sampleUrl?: string }) {
  const [state, dispatch] = useReducer(studioReducer, initialState);
  const [sample, setSample] = useState<HTMLImageElement | null>(null);
  const [fontStatus, setFontStatus] = useState<'loading' | 'fallback' | 'ready'>('loading');
  const fontFamily = fontStatus === 'ready' ? pretendardCardFont : systemCardFont;
  const [guides,setGuides] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const { current:image, busy:opening, open:openImage, reset:resetImage } = useLocalImage();
  const { current:backdrop, busy:openingBackdrop, open:openBackdrop } = useLocalImage();

  useEffect(() => {
    const image = new Image();
    image.onload = () => setSample(image);
    image.onerror = () => setMessage('예제 이미지를 불러오지 못했어요. 직접 스크린샷을 올릴 수 있어요.');
    image.src = sampleUrl;
    return () => { image.onload = null; image.onerror = null; };
  }, [sampleUrl]);

  useEffect(()=>{
    let mounted = true;
    const timeout = window.setTimeout(()=>setFontStatus('fallback'),fontFallbackMs);
    // 타임아웃은 화면 상태만 바꿉니다. 늦게 도착한 글꼴도 적용합니다.
    void loadCardFont().then(
      ()=>{ if (mounted) setFontStatus('ready'); },
      ()=>{ if (mounted) setFontStatus('fallback'); },
    ).finally(()=>window.clearTimeout(timeout));
    return ()=>{
      mounted = false;
      window.clearTimeout(timeout);
    };
  },[]);

  useEffect(()=>{
    function handlePaste(event: ClipboardEvent) {
      const items = event.clipboardData?.items;
      if (!items) return;
      const file = Array.from(items).find(item=>item.kind==='file' && item.type.startsWith('image/'))?.getAsFile();
      if (file) {
        event.preventDefault();
        void openImage(file,setMessage);
      }
    }
    document.addEventListener('paste',handlePaste);
    return ()=>document.removeEventListener('paste',handlePaste);
  },[openImage]);

  const recommendations = useMemo(()=>recommendColors(image ?? (sample ? {
    source:sample, width:sample.naturalWidth, height:sample.naturalHeight, name:'',
  } : null)),[sample,image]);
  const ready = Boolean(sample || image) && !opening && !openingBackdrop;

  async function handleSave() {
    if (!ready || saving) return;
    setSaving(true);
    setMessage('');
    try {
      await savePng(state, sample, { image, backdrop, recommendations, fontFamily });
      setMessage('PNG 다운로드를 시작했습니다.');
    } catch {
      setMessage('PNG를 만들지 못했어요. 다시 시도해 주세요.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="studio">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="wordmark"><span className="brand-icon" aria-hidden="true" />스냅카드</div>
          <ExportBar ready={ready} saving={saving} onSave={handleSave} />
        </div>
      </header>
      <main className="workspace">
        <div className="intro">
          <h1>스크린샷 스튜디오</h1>
          <p>스크린샷을 올려 원하는 규격의 홍보 카드로 만드세요. 이미지는 이 브라우저에서 처리해요.</p>
        </div>
        <div className="editor">
          <div className="preview-column">
            <UploadDropzone name={image?.name} busy={opening} onUpload={file=>void openImage(file,setMessage)}
              onReset={()=>{resetImage();setMessage('');}} />
            <p className="status" role="status">{openingBackdrop ? '배경 이미지를 여는 중…' : message}</p>
            <CanvasPreview state={state} sample={sample} image={image} backdrop={backdrop}
              recommendations={recommendations} fontFamily={fontFamily} usingFallback={fontStatus === 'fallback'} guides={guides} />
          </div>
          <div className="settings-column">
            <PresetSelector state={state} dispatch={dispatch} />
            <ControlPanel state={state} dispatch={dispatch} recommendations={recommendations}
              backdropName={backdrop?.name} onBackdrop={file=>void openBackdrop(file,setMessage)} guides={guides} onGuides={setGuides} />
          </div>
        </div>
      </main>
    </div>
  );
}
