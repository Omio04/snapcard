import { renderCard, type SampleImages } from '../render/renderCard';
import type { StudioImage, StudioState } from '../state';
import { buildZipBlob } from './zip';

type ExportImages = {
  image: StudioImage | null;
  beforeImage: StudioImage | null;
  afterImage: StudioImage | null;
  sectionImages: Record<string, StudioImage | null>;
  slideImages: Record<string, StudioImage | null>;
  backdrop: StudioImage | null;
  logo?: StudioImage | null;
  recommendations: string[][];
  fontFamily?: string;
};

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

async function renderToPngBlob(
  state: StudioState,
  samples: SampleImages,
  images: ExportImages,
  slideIndex?: number,
): Promise<Blob> {
  const canvas = document.createElement('canvas');
  renderCard(canvas, state, {
    scale: 1,
    samples,
    ...images,
    slideIndex,
  });

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('PNG를 생성하지 못했습니다.'));
    }, 'image/png');
  });
}

export function copyPng(state: StudioState, samples: SampleImages, images: ExportImages) {
  if (!navigator.clipboard?.write || typeof ClipboardItem === 'undefined') {
    throw new Error('이 브라우저에서는 이미지 복사를 지원하지 않아요. PNG 저장을 이용해 주세요.');
  }
  const png = renderToPngBlob(state, samples, images, state.activeSlideIndex);
  return navigator.clipboard.write([new ClipboardItem({ 'image/png': png })]);
}

export async function savePng(
  state: StudioState,
  samples: SampleImages,
  images: ExportImages,
) {
  const blob = await renderToPngBlob(state, samples, images, state.activeSlideIndex);
  const suffix =
    state.mode === 'slides'
      ? `slide_${String(state.activeSlideIndex + 1).padStart(2, '0')}`
      : state.mode === 'compare'
        ? `${state.presetId}_compare`
        : state.presetId === 'detail' && state.detailLayout === 'multi'
          ? 'detail_multi'
          : state.presetId;
  triggerDownload(blob, `snapcard_${suffix}.png`);
}

export async function saveSlidesZip(
  state: StudioState,
  samples: SampleImages,
  images: ExportImages,
) {
  const entries = [];
  for (let i = 0; i < state.slides.length; i++) {
    const blob = await renderToPngBlob(state, samples, images, i);
    const bytes = new Uint8Array(await blob.arrayBuffer());
    entries.push({
      name: `snapcard_${state.presetId}_slide_${String(i + 1).padStart(2, '0')}.png`,
      data: bytes,
    });
  }
  const zipBlob = buildZipBlob(entries);
  triggerDownload(zipBlob, `snapcard_${state.presetId}_${state.slides.length}slides.zip`);
}
