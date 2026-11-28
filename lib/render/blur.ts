function scratch(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('효과용 캔버스를 열 수 없어요.');
  return { canvas, context };
}

/** 필터 미지원 환경에서는 축소한 사본을 보간해서 흐림을 만듭니다. */
export function blurImage(context: CanvasRenderingContext2D, source: HTMLCanvasElement, radius: number) {
  const { width, height } = context.canvas;
  if (radius <= 0) {
    context.drawImage(source,0,0);
  } else if (typeof context.filter === 'string') {
    context.filter = `blur(${radius}px)`;
    context.drawImage(source,0,0);
    context.filter = 'none';
  } else {
    const divisor = Math.max(2,radius * .75);
    const small = scratch(Math.max(1,Math.ceil(width/divisor)),Math.max(1,Math.ceil(height/divisor)));
    small.context.imageSmoothingQuality = 'high';
    small.context.drawImage(source,0,0,small.canvas.width,small.canvas.height);
    context.imageSmoothingEnabled = true;
    context.drawImage(small.canvas,0,0,width,height);
  }
}

export function drawProgressiveBlur(context: CanvasRenderingContext2D, strength: number) {
  if (!strength) return;
  const { width, height } = context.canvas;
  const source = scratch(width,height);
  source.context.drawImage(context.canvas,0,0);
  const layer = scratch(width,height);
  const radius = Math.hypot(width,height)/2;
  const ratio = Math.min(width,height)/1080 * strength/100;
  context.save();
  context.resetTransform();
  for (const [blur, start, end] of [[8,.30,.66],[20,.48,.82],[40,.61,.96]]) {
    layer.context.clearRect(0,0,width,height);
    blurImage(layer.context,source.canvas,blur*ratio);
    const mask = layer.context.createRadialGradient(width/2,height/2,radius*start,width/2,height/2,radius*end);
    mask.addColorStop(0,'#0000');
    mask.addColorStop(1,'#000');
    layer.context.globalCompositeOperation = 'destination-in';
    layer.context.fillStyle = mask;
    layer.context.fillRect(0,0,width,height);
    layer.context.globalCompositeOperation = 'source-over';
    context.drawImage(layer.canvas,0,0);
  }
  context.restore();
}
