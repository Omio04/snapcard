import { useRef, useState } from 'react';

export function UploadDropzone({ name, busy, onUpload, onReset, label = '스크린샷 올리기', resetLabel = '이미지 제거' }: {
  name?: string; label?: string; resetLabel?: string; busy: boolean; onUpload: (file: File) => void; onReset: () => void;
}) {
  const picker = useRef<HTMLInputElement>(null);
  const camera = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  return (
    <div className="upload" data-dragging={dragging || undefined}
      onDragOver={event => { event.preventDefault(); setDragging(true); }}
      onDragLeave={event => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false); }}
      onDrop={event => {
        event.preventDefault();
        setDragging(false);
        const file = event.dataTransfer.files[0];
        if (file) onUpload(file);
      }}>
      <div className="upload-info">
        <strong>{busy ? '이미지를 여는 중…' : name || label}</strong>
        <span>파일 선택 · 끌어놓기 · Ctrl/⌘+V · 최대 10MB</span>
      </div>
      <div className="upload-actions">
        <button className="secondary-button" type="button" onClick={() => picker.current?.click()}>파일 선택</button>
        <button className="secondary-button" type="button" onClick={() => camera.current?.click()}>카메라</button>
        {name && <button className="secondary-button" type="button" onClick={onReset}>{resetLabel}</button>}
      </div>
      <input hidden ref={picker} aria-label="스크린샷 파일" type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/bmp,image/avif"
        onChange={event => { const file = event.target.files?.[0]; if (file) onUpload(file); event.target.value = ''; }} />
      <input hidden ref={camera} aria-label="카메라 사진" type="file" accept="image/jpeg,image/png,image/webp" capture="environment"
        onChange={event => { const file = event.target.files?.[0]; if (file) onUpload(file); event.target.value = ''; }} />
    </div>
  );
}
