import type { StudioImage } from './state';

export type LocalImage = StudioImage & { dispose: () => void };
const maxBytes = 10 * 1024 * 1024;
const maxEdge = 2400;

async function decode(file: File) {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file);
      return { source: bitmap, width: bitmap.width, height: bitmap.height, dispose: () => bitmap.close() };
    } catch {
      // 브라우저의 이미지 요소가 읽을 수 있는 형식은 로컬 URL로 한 번 더 시도합니다.
    }
  }
  const url = URL.createObjectURL(file);
  const image = new Image();
  try {
    image.src = url;
    await image.decode();
    return { source: image, width: image.naturalWidth, height: image.naturalHeight, dispose: () => URL.revokeObjectURL(url) };
  } catch {
    URL.revokeObjectURL(url);
    throw new Error('이미지를 열 수 없어요. JPG, PNG 또는 WebP로 다시 저장해 주세요.');
  }
}

export async function loadImage(file: File, prepared = false): Promise<LocalImage> {
  if (/\.hei[cf]$/i.test(file.name) || /^image\/hei[cf](?:-sequence)?$/i.test(file.type)) {
    throw new Error('아이폰 HEIC·HEIF는 JPG 또는 PNG로 변환해 올려 주세요.');
  }
  if (!prepared && file.size > maxBytes) throw new Error('10MB 이하의 이미지를 선택해 주세요.');
  if (!/^image\/(jpeg|png|webp|gif|bmp|avif|x-png)$/i.test(file.type) &&
      !(file.type === '' && /\.(jpe?g|png|webp|gif|bmp|avif)$/i.test(file.name))) {
    throw new Error('JPG, PNG 또는 WebP 같은 사진 파일을 올려 주세요.');
  }

  const image = await decode(file);
  const scale = maxEdge / Math.max(image.width, image.height);
  if (scale >= 1) return { ...image, name: file.name };

  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  try {
    const context = canvas.getContext('2d');
    if (!context) throw new Error('이미지 크기를 줄일 수 없어요.');
    context.imageSmoothingQuality = 'high';
    context.drawImage(image.source, 0, 0, canvas.width, canvas.height);
    return {
      source: canvas, width: canvas.width, height: canvas.height, name: file.name,
      dispose: () => { canvas.width = 0; canvas.height = 0; },
    };
  } finally {
    image.dispose();
  }
}
