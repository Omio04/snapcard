import { useEffect, useRef, useState, type PointerEvent } from 'react';
import type { StudioImage } from '../../lib/state';

type Point = { x: number; y: number };

export function ImageMarks({ image, onSave, onClose }: {
  image: StudioImage; onSave: (file: File) => void; onClose: () => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const start = useRef<Point | null>(null);
  const [kind, setKind] = useState<'mosaic' | 'cover' | 'outline'>('cover');
  const [changed, setChanged] = useState(false);
  const [drag, setDrag] = useState<{ from: Point; to: Point } | null>(null);
  const [applying, setApplying] = useState(false);
  const [error, setError] = useState(false);
  useEffect(() => {
    canvas.current?.getContext('2d')?.drawImage(image.source, 0, 0, image.width, image.height);
  }, [image]);

  function point(event: PointerEvent<HTMLCanvasElement>) {
    const bounds = event.currentTarget.getBoundingClientRect();
    return {
      x: Math.min(image.width, Math.max(0, (event.clientX - bounds.left) * image.width / bounds.width)),
      y: Math.min(image.height, Math.max(0, (event.clientY - bounds.top) * image.height / bounds.height)),
    };
  }

  function finish(event: PointerEvent<HTMLCanvasElement>) {
    const begin = start.current;
    start.current = null;
    setDrag(null);
    const ctx = event.currentTarget.getContext('2d');
    if (!begin || !ctx) return;
    const end = point(event);
    const x = Math.floor(Math.min(begin.x, end.x));
    const y = Math.floor(Math.min(begin.y, end.y));
    const w = Math.ceil(Math.max(begin.x, end.x)) - x;
    const h = Math.ceil(Math.max(begin.y, end.y)) - y;
    if (w < 2 || h < 2) return;
    if (kind === 'mosaic') {
      const pixels = document.createElement('canvas');
      pixels.width = Math.max(1, Math.ceil(w / 16));
      pixels.height = Math.max(1, Math.ceil(h / 16));
      pixels.getContext('2d')?.drawImage(event.currentTarget, x, y, w, h, 0, 0, pixels.width, pixels.height);
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(pixels, x, y, w, h);
      ctx.restore();
    } else if (kind === 'cover') {
      ctx.fillStyle = '#171719';
      ctx.fillRect(x, y, w, h);
    } else {
      ctx.strokeStyle = '#f94b35';
      ctx.lineWidth = Math.max(3, image.width / 240);
      ctx.strokeRect(x, y, w, h);
    }
    setChanged(true);
  }

  return <section className="mark-editor" aria-label="이미지 영역 편집">
    <label>편집 도구 <select value={kind} onChange={event => setKind(event.target.value as typeof kind)}>
      <option value="cover">불투명 가리기</option><option value="mosaic">모자이크</option><option value="outline">강조 박스</option>
    </select></label>
    <p>이미지에서 영역을 드래그하세요. 개인정보에는 불투명 가리기를 사용하세요.</p>
    <div className="mark-surface">
      <canvas ref={canvas} width={image.width} height={image.height} aria-label="드래그할 원본 이미지"
        onPointerDown={event => {
          if (applying || !event.isPrimary || event.button !== 0) return;
          const from = point(event);
          start.current = from;
          setDrag({ from, to: from });
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={event => { if (start.current && event.isPrimary) setDrag({ from: start.current, to: point(event) }); }}
        onPointerCancel={() => { start.current = null; setDrag(null); }} onPointerUp={event => { if (event.isPrimary) finish(event); }} />
      {drag && <div className="mark-selection" aria-hidden="true" style={{
        left: Math.min(drag.from.x, drag.to.x) / image.width * 100 + '%',
        top: Math.min(drag.from.y, drag.to.y) / image.height * 100 + '%',
        width: Math.abs(drag.from.x - drag.to.x) / image.width * 100 + '%',
        height: Math.abs(drag.from.y - drag.to.y) / image.height * 100 + '%',
      }} />}
    </div>
    {error && <p role="alert">편집한 이미지를 만들지 못했어요. 다시 시도해 주세요.</p>}
    <button type="button" disabled={!changed || applying} onClick={() => {
      if (!canvas.current) return;
      setApplying(true);
      setError(false);
      canvas.current.toBlob(blob => {
        setApplying(false);
        if (blob) onSave(new File([blob], image.name.replace(/\.[^.]+$/, '') + '-edited.png', { type: 'image/png' }));
        else setError(true);
      }, 'image/png');
    }}>이미지에 적용</button>
    <button type="button" disabled={applying} onClick={onClose}>취소</button>
  </section>;
}
