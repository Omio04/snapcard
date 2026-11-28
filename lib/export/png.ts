import { renderCard } from '../render/renderCard';
import type { StudioImage, StudioState } from '../state';

export async function savePng(state: StudioState, sample: HTMLImageElement | null, images?: {
  image: StudioImage | null; backdrop: StudioImage | null; recommendations: string[][]; fontFamily?: string;
}) {
  const canvas = document.createElement('canvas');
  renderCard(canvas, state, { scale: 1, sample, ...images });

  const png = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('PNG를 생성하지 못했습니다.'));
    }, 'image/png');
  });

  const url = URL.createObjectURL(png);
  const link = document.createElement('a');
  link.href = url;
  link.download = `snapcard_${state.presetId}.png`;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
