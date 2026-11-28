import type { StudioImage, StudioState } from '../state';

export function drawCover(context: CanvasRenderingContext2D, image: StudioImage, x: number, y: number, width: number, height: number) {
  const scale = Math.max(width / image.width, height / image.height);
  const sourceWidth = width / scale;
  const sourceHeight = height / scale;
  context.drawImage(image.source, (image.width - sourceWidth) / 2, (image.height - sourceHeight) / 2,
    sourceWidth, sourceHeight, x, y, width, height);
}

export function drawBackground(
  context: CanvasRenderingContext2D, width: number, height: number,
  background: StudioState['background'], palette: string[], image: StudioImage | null,
) {
  const colors = background.kind === 'recommended' ? palette : background.colors;
  context.fillStyle = colors[0];
  context.fillRect(0, 0, width, height);
  if (background.kind === 'image' && image) {
    drawCover(context, image, 0, 0, width, height);
    context.fillStyle = `rgba(0,0,0,${background.overlay})`;
    context.fillRect(0, 0, width, height);
  }
  if (background.kind === 'linear') {
    const radians = (background.angle - 90) * Math.PI / 180;
    const dx = Math.cos(radians), dy = Math.sin(radians);
    const span = (Math.abs(dx) * width + Math.abs(dy) * height) / 2;
    const gradient = context.createLinearGradient(width / 2 - dx * span, height / 2 - dy * span,
      width / 2 + dx * span, height / 2 + dy * span);
    colors.forEach((color, i) => gradient.addColorStop(i / (colors.length - 1), color));
    context.fillStyle = gradient;
    context.fillRect(0, 0, width, height);
  }
  if (background.kind === 'mesh' || background.kind === 'recommended') {
    const blobs = [[.05,.19,.74], [.91,.30,.76], [.47,.94,.71]];
    colors.forEach((color, i) => {
      const [x,y,radius] = blobs[i];
      const gradient = context.createRadialGradient(x * width, y * height, 0, x * width, y * height, radius * Math.max(width,height));
      gradient.addColorStop(0, color);
      gradient.addColorStop(1, color + '00');
      context.fillStyle = gradient;
      context.fillRect(0, 0, width, height);
    });
  }
}
