import { systemCardFont } from '../card-font';
import { recommendColors } from '../colors/extract';
import { getDimensions } from '../presets';
import type { StudioImage, StudioState } from '../state';
import { drawBackground } from './background';
import { drawProgressiveBlur } from './blur';
import { planCopy } from './copy';
import { drawFrame } from './frame';
import { drawShadow } from './shadow';

type RenderOptions = {
  scale: number;
  sample: HTMLImageElement | null;
  image?: StudioImage | null;
  backdrop?: StudioImage | null;
  recommendations?: string[][];
  preview?: boolean;
  guides?: boolean;
  fontFamily?: string;
};

export function renderCard(canvas: HTMLCanvasElement, state: StudioState, options: RenderOptions) {
  const { width, height } = getDimensions(state.presetId, state.detailWidth);
  const pixelWidth = Math.round(width * options.scale);
  const pixelHeight = Math.round(height * options.scale);
  if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
  if (canvas.height !== pixelHeight) canvas.height = pixelHeight;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('캔버스를 열 수 없습니다.');
  const scale = pixelWidth/width;
  context.setTransform(scale,0,0,pixelHeight/height,0,0);
  context.imageSmoothingQuality = 'high';
  const image = options.image ?? (options.sample ? {
    source: options.sample, width: options.sample.naturalWidth, height: options.sample.naturalHeight, name: '',
  } : null);
  const recommendations = options.recommendations ?? recommendColors(image);
  drawBackground(context,width,height,state.background,recommendations[state.background.recommendation],options.backdrop ?? null);
  drawProgressiveBlur(context,state.effect.progressiveBlur);

  const inset = width*.083;
  const fontFamily = options.fontFamily ?? systemCardFont;
  const text = planCopy(context,state.copy,width,inset,fontFamily);
  const copyTop = state.copy.position === 'top';
  const roomForCopy = text.height ? text.height+width*.027 : 0;
  const marginY = Math.min(inset,height*.083);
  const slotTop = marginY+(copyTop ? roomForCopy : 0);
  const slotHeight = Math.max(1,height-marginY*2-roomForCopy);
  const ratio = state.frame.kind === 'phone' ? .5
    : Math.min(2.5,Math.max(.45,image ? image.width/image.height : 1.5));
  const outerRatio = state.frame.kind === 'browser' ? 1/(1/ratio+.067) : ratio;
  const rotation = state.effect.tilt*Math.PI/180;
  const cos = Math.cos(rotation), sin = Math.abs(Math.sin(rotation));
  const frameHeight = Math.min((width-inset*2)/(outerRatio*cos+sin),slotHeight/(cos+outerRatio*sin));
  const frameWidth = frameHeight*outerRatio;
  const centerX = width/2, centerY = slotTop+slotHeight/2;
  const radius = state.frame.radius*width/1080;
  const frame = { x:centerX-frameWidth/2,y:centerY-frameHeight/2,width:frameWidth,height:frameHeight };
  drawShadow(context,frame,radius,rotation,state.effect.shadow,scale,width);

  context.save();
  context.translate(centerX,centerY);
  context.rotate(rotation);
  drawFrame(context,frameWidth,frameHeight,state.frame,radius,image,fontFamily);
  context.restore();
  text.draw(copyTop ? marginY : height-marginY-text.height);

  if (options.preview && options.guides) {
    context.save();
    context.strokeStyle = '#fff';
    context.lineWidth = 2;
    context.setLineDash([8,6]);
    context.strokeRect(inset,marginY,width-inset*2,height-marginY*2);
    context.restore();
  }
}
