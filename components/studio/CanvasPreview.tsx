import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { getResolvedDimensions, renderCard, type SampleImages } from '../../lib/render/renderCard';
import type { StudioImage, StudioState } from '../../lib/state';

export function CanvasPreview({
  state,
  samples,
  image,
  beforeImage,
  afterImage,
  sectionImages,
  slideImages,
  backdrop,
  logo,
  recommendations,
  fontFamily,
  usingFallback,
  guides,
  onSelectSlide,
  onAddSlide,
  onRemoveSlide,
}: {
  state: StudioState;
  samples: SampleImages;
  image: StudioImage | null;
  beforeImage: StudioImage | null;
  afterImage: StudioImage | null;
  sectionImages: Record<string, StudioImage | null>;
  slideImages: Record<string, StudioImage | null>;
  backdrop: StudioImage | null;
  logo: StudioImage | null;
  recommendations: string[][];
  fontFamily: string;
  usingFallback: boolean;
  guides: boolean;
  onSelectSlide: (index: number) => void;
  onAddSlide: () => void;
  onRemoveSlide: (index: number) => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [displayWidth, setDisplayWidth] = useState(0);
  useEffect(() => {
    if (!canvas.current) return;
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(([entry]) => setDisplayWidth(entry.contentRect.width));
    observer.observe(canvas.current);
    return () => observer.disconnect();
  }, []);
  const { width, height } = getResolvedDimensions(state, { samples, image, slideImages });

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      if (canvas.current) {
        renderCard(canvas.current, state, {
          scale: displayWidth ? Math.min(1, displayWidth * (window.devicePixelRatio || 1) / width) : 0.55,
          samples,
          image,
          beforeImage,
          afterImage,
          sectionImages,
          slideImages,
          backdrop,
          logo,
          recommendations,
          fontFamily,
          preview: true,
          guides,
        });
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [state, samples, image, beforeImage, afterImage, sectionImages, slideImages, backdrop, logo, recommendations, fontFamily, guides, width, displayWidth]);

  const previewWidth =
    state.presetId === 'detail' && state.detailLayout === 'multi'
      ? Math.min(width * 0.52, 460)
      : Math.min(width * 0.55, (540 * width) / height);

  return (
    <section className="preview" aria-labelledby="preview-heading">
      <header className="preview-header">
        <h2 id="preview-heading">
          {state.mode === 'slides'
            ? `미리보기 · 슬라이드 ${state.activeSlideIndex + 1}/${state.slides.length}`
            : state.mode === 'compare'
              ? '미리보기 · 전/후 비교'
              : '미리보기'}
        </h2>
        <span aria-live="polite">{width} × {height} px</span>
      </header>

      {state.mode === 'slides' && (
        <div className="slide-strip" role="tablist" aria-label="카드뉴스 슬라이드 목록">
          {state.slides.map((slide, idx) => (
            <div key={slide.id} className="slide-tab-wrap">
              <button
                type="button"
                role="tab"
                className="slide-tab"
                aria-selected={idx === state.activeSlideIndex}
                onClick={() => onSelectSlide(idx)}
              >
                <span className="slide-num">{idx + 1}</span>
                <span className="slide-label">{slide.badge || `슬라이드 ${idx + 1}`}{state.personal && !slideImages[slide.id] ? ' · 이미지 필요' : ''}</span>
              </button>
              {state.slides.length > 2 && (
                <button
                  type="button"
                  className="slide-del"
                  aria-label={`슬라이드 ${idx + 1} 삭제`}
                  onClick={() => onRemoveSlide(idx)}
                >
                  ×
                </button>
              )}
            </div>
          ))}
          {state.slides.length < 4 && (
            <button type="button" className="slide-add" onClick={onAddSlide}>
              + 슬라이드 ({state.slides.length}/4)
            </button>
          )}
        </div>
      )}

      <div className="stage">
        <canvas
          ref={canvas}
          role="img"
          aria-label={`카드 미리보기, 저장 크기 ${width} × ${height} 픽셀`}
          style={{ width: `min(100%, ${previewWidth}px)`, aspectRatio: width / height, '--preview-ratio': width / height } as CSSProperties}
        />
      </div>
      {usingFallback && <p className="font-status">시스템 글꼴로 표시 중이에요.</p>}
    </section>
  );
}
