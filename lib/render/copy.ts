import type { StudioState } from '../state';
import { roundedBox } from './frame';
import { fitText, wrapHeadline } from './text';

export function inkOn(hex: string) {
  const [r,g,b] = [1,3,5].map(offset=>{
    const s = parseInt(hex.slice(offset,offset+2),16)/255;
    return s <= .04045 ? s/12.92 : ((s+.055)/1.055)**2.4;
  });
  return .2126*r + .7152*g + .0722*b > .179 ? '#231a25' : '#fff';
}

function drawBadge(
  context: CanvasRenderingContext2D, copy: StudioState['copy'], text: string, x: number, y: number,
  width: number, height: number, ink: string,
) {
  const mid = y+height/2;
  context.fillStyle = copy.accent;
  if (copy.badgeStyle === 'pill') {
    context.fill(roundedBox(x,y,width,height,height/2));
  } else if (copy.badgeStyle === 'highlight') {
    context.fill(roundedBox(x,y+height*.2,width,height*.66,height*.1));
  } else if (copy.badgeStyle === 'bubble') {
    context.fill(roundedBox(x,y,width,height*.87,height*.29));
    context.beginPath();
    context.moveTo(x+height*.42,y+height*.72);
    context.lineTo(x+height*.75,y+height*.72);
    context.lineTo(x+height*.48,y+height);
    context.closePath();
    context.fill();
  } else {
    context.beginPath();
    context.moveTo(x,y+height*.15);
    context.lineTo(x+width-height*.42,y+height*.15);
    context.lineTo(x+width,mid);
    context.lineTo(x+width-height*.42,y+height*.85);
    context.lineTo(x,y+height*.85);
    context.closePath();
    context.fill();
  }
  context.fillStyle = ink;
  context.textAlign = 'center';
  context.fillText(text,x+width/2-(copy.badgeStyle === 'tag' ? height*.10 : 0),
    mid-(copy.badgeStyle === 'bubble' ? height*.055 : 0));
}

export function planCopy(context: CanvasRenderingContext2D, copy: StudioState['copy'], width: number, inset: number, fontFamily: string) {
  const titleSize = width * .065 * copy.size / 100;
  const subtitleSize = width*.030;
  const badgeSize = width*.024;
  const maxWidth = width-inset*2;
  const left = copy.align === 'left';
  const x = left ? inset : width/2;
  const gap = width*.012;
  const titleFont = `700 ${titleSize}px ${fontFamily}`;
  const subtitleFont = `400 ${subtitleSize}px ${fontFamily}`;
  const badgeFont = `700 ${badgeSize}px ${fontFamily}`;
  const titleSpacing = `${-titleSize*.02}px`;

  context.save();
  context.font = titleFont;
  if ('letterSpacing' in context) context.letterSpacing = titleSpacing;
  const lines = wrapHeadline(context,copy.headline,maxWidth);
  if ('letterSpacing' in context) context.letterSpacing = '0px';
  context.font = subtitleFont;
  const subtitle = fitText(context,copy.subline.trim(),maxWidth);
  context.font = badgeFont;
  const badgeHeight = badgeSize*1.75;
  const badge = fitText(context,copy.badge.trim(),maxWidth-badgeHeight*1.2);
  const badgeWidth = context.measureText(badge).width+badgeHeight*1.2;
  context.restore();

  const lineHeight = titleSize*1.35;
  const subtitleHeight = subtitleSize*1.35;
  const groups = Number(!!badge)+Number(!!lines.length)+Number(!!subtitle);
  const height = (badge ? badgeHeight : 0)+lines.length*lineHeight+
    (subtitle ? subtitleHeight : 0)+Math.max(0,groups-1)*gap;

  function draw(y: number) {
    context.save();
    context.textBaseline = 'middle';
    if (badge) {
      context.font = badgeFont;
      drawBadge(context,copy,badge,left ? x : x-badgeWidth/2,y,badgeWidth,badgeHeight,inkOn(copy.accent));
      y += badgeHeight+gap;
    }
    context.textAlign = copy.align;
    context.fillStyle = copy.color;
    context.font = titleFont;
    if ('letterSpacing' in context) context.letterSpacing = titleSpacing;
    for (const line of lines) {
      context.fillText(line,x,y+lineHeight/2);
      y += lineHeight;
    }
    if (subtitle) {
      if ('letterSpacing' in context) context.letterSpacing = '0px';
      context.font = subtitleFont;
      context.fillText(subtitle,x,y+(lines.length ? gap : 0)+subtitleHeight/2);
    }
    context.restore();
  }

  return { height, draw };
}
