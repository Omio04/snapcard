import type { CompareImagePosition, StudioImage, StudioState } from '../state';

export type Box = { x: number; y: number; width: number; height: number };

export function roundedBox(x: number, y: number, width: number, height: number, radius: number) {
  const path = new Path2D();
  path.roundRect(x, y, width, height, Math.min(radius,width/2,height/2));
  return path;
}

export function drawFrame(
  context: CanvasRenderingContext2D, width: number, height: number,
  frame: StudioState['frame'], radius: number, image: StudioImage | null, fontFamily: string,
  position?: CompareImagePosition,
) {
  const x = -width/2, y = -height/2;
  const dark = frame.tone === 'dark';
  const phone = frame.kind === 'phone';
  const browser = frame.kind === 'browser';
  const edge = phone ? width * .032 : 0;
  const bar = browser ? Math.min(width * .067, height * .22) : 0;
  context.save();
  context.clip(roundedBox(x,y,width,height,radius));
  context.fillStyle = dark ? '#1f2028' : '#fbf8f5';
  context.fillRect(x,y,width,height);
  context.save();
  context.clip(roundedBox(x+edge,y+bar+edge,width-edge*2,height-bar-edge*2,phone ? Math.max(0,radius-edge) : 0));
  context.fillStyle = dark ? '#30313b' : '#ede6df';
  context.fillRect(x+edge,y+bar+edge,width-edge*2,height-bar-edge*2);
  if (image) {
    const left = x + edge;
    const top = y + bar + edge;
    const sw = width - edge * 2;
    const sh = height - bar - edge * 2;
    const fit = frame.fit === 'cover' ? Math.max : Math.min;
    const factor = fit(sw / image.width, sh / image.height) * (position?.zoom ?? 100) / 100;
    const w = image.width * factor;
    const h = image.height * factor;
    const offsetX = sw * (position?.x ?? 0) / 100;
    const offsetY = sh * (position?.y ?? 0) / 100;
    context.drawImage(image.source, left + (sw - w) / 2 + offsetX, top + (sh - h) / 2 + offsetY, w, h);
  }
  context.restore();

  if (browser) {
    const dotColors = ['#ee8b78','#efbf68','#8fc19c'];
    const dotSize = bar * .085;
    dotColors.forEach((color,i) => {
      context.fillStyle = color;
      context.beginPath();
      context.arc(x+bar*(.44+i*.28),y+bar/2,dotSize,0,Math.PI*2);
      context.fill();
    });
    const addressX = x+bar*1.42, addressWidth = width-bar*1.82;
    context.fillStyle = dark ? '#383943' : '#ece6e1';
    context.fill(roundedBox(addressX,y+bar*.22,addressWidth,bar*.56,bar*.21));
    if (frame.url.trim()) {
      context.fillStyle = dark ? '#dedce3' : '#665954';
      context.font = `600 ${bar*.29}px ${fontFamily}`;
      context.textBaseline = 'middle';
      context.textAlign = 'center';
      context.fillText(frame.url.trim(),addressX+addressWidth/2,y+bar*.51,addressWidth*.9);
    }
  }
  if (phone) {
    context.fillStyle = dark ? '#1f2028' : '#fbf8f5';
    context.fill(roundedBox(-width*.14,y+edge*1.6,width*.28,width*.059,width*.03));
    context.fillStyle = dark ? '#f1eff6' : '#29232d';
    context.fill(roundedBox(-width*.12,y+height-edge*1.7,width*.24,width*.012,width*.006));
  }
  context.restore();
}
