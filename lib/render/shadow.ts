import { blurImage } from './blur';
import { roundedBox, type Box } from './frame';

export function drawShadow(
  context: CanvasRenderingContext2D, frame: Box, radius: number, rotation: number,
  strength: number, scale: number, width: number,
) {
  if (!strength) return;
  const { canvas } = context;
  const mask = document.createElement('canvas');
  mask.width = canvas.width;
  mask.height = canvas.height;
  const shadow = mask.getContext('2d');
  if (!shadow) return;
  shadow.scale(scale,scale);
  shadow.translate(frame.x + frame.width/2,frame.y + frame.height/2 + width*.019);
  shadow.rotate(rotation);
  shadow.fillStyle = '#241c27';
  shadow.fill(roundedBox(-frame.width/2,-frame.height/2,frame.width,frame.height,radius));

  context.save();
  context.resetTransform();
  context.globalAlpha = strength/100*.64;
  blurImage(context,mask,width*scale*(.014+strength/100*.036));
  context.restore();
}
