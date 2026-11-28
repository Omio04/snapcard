import { useEffect, useRef } from 'react';
import { getDimensions } from '../../lib/presets';
import { renderCard } from '../../lib/render/renderCard';
import type { StudioImage, StudioState } from '../../lib/state';

export function CanvasPreview({ state, sample, image, backdrop, recommendations, fontReady, fontFailed, guides }: {
  state: StudioState; sample: HTMLImageElement | null; image: StudioImage | null; backdrop: StudioImage | null;
  recommendations: string[][]; fontReady: boolean; fontFailed: boolean; guides: boolean;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const { width, height } = getDimensions(state.presetId, state.detailWidth);

  useEffect(() => {
    if (!fontReady) return;
    const frame = requestAnimationFrame(() => {
      if (canvas.current) renderCard(canvas.current,state,{ scale:.55, sample,image,backdrop,recommendations,preview:true,guides });
    });
    return () => cancelAnimationFrame(frame);
  }, [state,sample,image,backdrop,recommendations,fontReady,guides]);

  return (
    <section className="preview" aria-labelledby="preview-heading">
      <header className="preview-header">
        <h2 id="preview-heading">미리보기</h2>
        <span aria-live="polite">{width} × {height} px</span>
      </header>
      <div className="stage" aria-busy={!fontReady && !fontFailed}>
        {fontReady ? <canvas
          ref={canvas}
          role="img"
          aria-label={`카드 미리보기, 저장 크기 ${width} × ${height} 픽셀`}
          style={{ width: `min(100%, ${Math.min(width * 0.55, 525 * width / height)}px)`, aspectRatio: `${width} / ${height}` }}
        /> : <p role="status" className="canvas-loading">{fontFailed
          ? '글꼴을 불러오지 못했어요. 새로고침해 주세요.'
          : '한글 글꼴을 불러오는 중…'}</p>}
      </div>
    </section>
  );
}
