import { useEffect, useRef } from 'react';
import { getDimensions } from '../../lib/presets';
import { renderCard } from '../../lib/render/renderCard';
import type { StudioImage, StudioState } from '../../lib/state';

export function CanvasPreview({ state, sample, image, backdrop, recommendations, fontFamily, usingFallback, guides }: {
  state: StudioState; sample: HTMLImageElement | null; image: StudioImage | null; backdrop: StudioImage | null;
  recommendations: string[][]; fontFamily: string; usingFallback: boolean; guides: boolean;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const { width, height } = getDimensions(state.presetId, state.detailWidth);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      if (canvas.current) renderCard(canvas.current,state,{ scale:.55, sample,image,backdrop,recommendations,fontFamily,preview:true,guides });
    });
    return () => cancelAnimationFrame(frame);
  }, [state,sample,image,backdrop,recommendations,fontFamily,guides]);

  return (
    <section className="preview" aria-labelledby="preview-heading">
      <header className="preview-header">
        <h2 id="preview-heading">미리보기</h2>
        <span aria-live="polite">{width} × {height} px</span>
      </header>
      <div className="stage">
        <canvas
          ref={canvas}
          role="img"
          aria-label={`카드 미리보기, 저장 크기 ${width} × ${height} 픽셀`}
          style={{ width: `min(100%, ${Math.min(width * 0.55, 525 * width / height)}px)`, aspectRatio: `${width} / ${height}` }}
        />
      </div>
      {usingFallback && <p className="font-status">시스템 글꼴로 표시 중이에요.</p>}
    </section>
  );
}
