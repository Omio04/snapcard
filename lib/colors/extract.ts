import type { StudioImage } from '../state';

type RGB = [number, number, number];
const fallback: RGB[] = [[219, 126, 114], [245, 186, 144], [146, 111, 173], [250, 219, 185]];
const distance = (a: RGB, b: RGB) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
const mix = (a: RGB, b: RGB, amount: number): RGB =>
  a.map((channel, i) => channel * (1 - amount) + b[i] * amount) as RGB;
const hex = (color: RGB) => '#' + color.map(channel => Math.round(channel).toString(16).padStart(2, '0')).join('');
const saturation = (color: RGB) => Math.max(...color) - Math.min(...color);

function extract(image: StudioImage): RGB[] {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 32;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) return fallback;
  context.drawImage(image.source, 0, 0, 32, 32);
  const rgba = context.getImageData(0, 0, 32, 32).data;
  const colors: RGB[] = [];
  for (let i = 0; i < rgba.length; i += 4) {
    if (rgba[i + 3] >= 128) colors.push([rgba[i], rgba[i + 1], rgba[i + 2]]);
  }
  if (!colors.length) return fallback;

  // 채도가 높은 색을 먼저 고르고, 나머지는 서로 먼 색으로 초기화합니다.
  const first = colors.reduce((best, color) => saturation(color) > saturation(best) ? color : best);
  let centers = [first];
  while (centers.length < 4) {
    const separation = (color: RGB) => Math.min(...centers.map(center => distance(color, center)));
    centers.push(colors.reduce((best, color) => separation(color) > separation(best) ? color : best));
  }
  for (let iteration = 0; iteration < 5; iteration++) {
    const sums = centers.map(() => ({ rgb: [0, 0, 0] as RGB, size: 0 }));
    for (const color of colors) {
      const nearest = centers.reduce((best, center, i) => distance(center, color) < distance(centers[best], color) ? i : best, 0);
      const group = sums[nearest];
      group.size++;
      color.forEach((channel, i) => { group.rgb[i] += channel; });
    }
    centers = sums.map(({ rgb, size }, i) => size ? rgb.map(value => value / size) as RGB : centers[i]);
  }
  return centers.sort((a, b) => saturation(b) - saturation(a));
}

export function recommendColors(image: StudioImage | null): string[][] {
  const [a, b, c, d] = image ? extract(image) : fallback;
  return [
    [mix(a, [255, 239, 228], .64), mix(b, [244, 169, 151], .35), mix(c, [251, 219, 203], .55)],
    [mix(b, [229, 247, 236], .74), mix(a, [138, 217, 183], .58), mix(d, [246, 241, 214], .62)],
    [mix(c, [234, 225, 255], .70), mix(a, [161, 130, 210], .60), mix(b, [255, 217, 239], .64)],
    [mix(d, [251, 238, 205], .79), mix(c, [228, 172, 105], .62), mix(a, [247, 214, 172], .72)],
  ].map(palette => palette.map(hex));
}
