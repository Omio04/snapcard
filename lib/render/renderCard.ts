import { systemCardFont } from '../card-font';
import { recommendColors } from '../colors/extract';
import { getDimensions } from '../presets';
import type { StudioImage, StudioState } from '../state';
import { drawBackground } from './background';
import { drawProgressiveBlur } from './blur';
import { inkOn, planCopy } from './copy';
import { drawFrame, roundedBox } from './frame';
import { drawShadow } from './shadow';
import { fitText } from './text';

export type SampleImages = {
  dashboard: HTMLImageElement | null;
  before: HTMLImageElement | null;
  after: HTMLImageElement | null;
};

export type RenderOptions = {
  scale: number;
  samples: SampleImages;
  image?: StudioImage | null;
  beforeImage?: StudioImage | null;
  afterImage?: StudioImage | null;
  sectionImages?: Record<string, StudioImage | null>;
  slideImages?: Record<string, StudioImage | null>;
  slideIndex?: number;
  backdrop?: StudioImage | null;
  logo?: StudioImage | null;
  recommendations?: string[][];
  preview?: boolean;
  guides?: boolean;
  fontFamily?: string;
};

function toStudioImage(img: HTMLImageElement | null, name = ''): StudioImage | null {
  if (!img || !img.naturalWidth || !img.naturalHeight) return null;
  return { source: img, width: img.naturalWidth, height: img.naturalHeight, name };
}

export function resolveSample(samples: SampleImages, key: 'dashboard' | 'before' | 'after'): StudioImage | null {
  return toStudioImage(samples[key] ?? samples.dashboard, key);
}

export function getResolvedDimensions(state: StudioState, options: Pick<RenderOptions, 'samples' | 'image' | 'slideImages' | 'slideIndex'>) {
  let activeImage: StudioImage | null = options.image ?? resolveSample(options.samples, 'dashboard');
  if (state.mode === 'slides') {
    const idx = options.slideIndex ?? state.activeSlideIndex;
    const slide = state.slides[idx] ?? state.slides[0];
    if (slide) {
      activeImage = options.slideImages?.[slide.id] ?? resolveSample(options.samples, slide.sampleKey);
    }
  }
  const imageAspect = activeImage ? activeImage.width / activeImage.height : 1.6;
  return getDimensions(state.presetId, state.detailWidth, {
    detailLayout: state.detailLayout,
    sectionCount: state.detailSections.length,
    imageAspect,
    mode: state.mode,
    compareLayout: state.compare.layout,
  });
}

function drawPillTag(
  context: CanvasRenderingContext2D,
  text: string,
  centerX: number,
  y: number,
  fontSize: number,
  fontFamily: string,
  bgColor: string,
  textColor: string,
) {
  if (!text.trim()) return;
  context.save();
  context.font = `700 ${fontSize}px ${fontFamily}`;
  const padX = fontSize * 0.9;
  const height = fontSize * 1.95;
  const textW = context.measureText(text).width;
  const width = textW + padX * 2;
  const x = centerX - width / 2;
  context.fillStyle = bgColor;
  context.fill(roundedBox(x, y, width, height, height / 2));
  context.fillStyle = textColor;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(text, centerX, y + height / 2 + fontSize * 0.04);
  context.restore();
}

function drawFramedImage(
  context: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  maxW: number,
  maxH: number,
  state: StudioState,
  image: StudioImage | null,
  fontFamily: string,
  scale: number,
  canvasWidth: number,
  rotation: number,
) {
  const ratio = state.frame.kind === 'phone'
    ? 0.5
    : Math.min(2.4, Math.max(0.45, image ? image.width / image.height : 1.6));
  const outerRatio = state.frame.kind === 'browser' ? 1 / (1 / ratio + 0.067) : ratio;
  const cos = Math.cos(rotation);
  const sin = Math.abs(Math.sin(rotation));
  const frameHeight = Math.min(maxW / (outerRatio * cos + sin), maxH / (cos + outerRatio * sin));
  const frameWidth = frameHeight * outerRatio;
  const radius = state.frame.radius * canvasWidth / 1080;
  const frame = {
    x: cx - frameWidth / 2,
    y: cy - frameHeight / 2,
    width: frameWidth,
    height: frameHeight,
  };
  drawShadow(context, frame, radius, rotation, state.effect.shadow, scale, canvasWidth);
  context.save();
  context.translate(cx, cy);
  context.rotate(rotation);
  drawFrame(context, frameWidth, frameHeight, state.frame, radius, image, fontFamily);
  context.restore();
  return frame;
}

export function renderCard(canvas: HTMLCanvasElement, state: StudioState, options: RenderOptions) {
  const { width, height } = getResolvedDimensions(state, options);
  const pixelWidth = Math.round(width * options.scale);
  const pixelHeight = Math.round(height * options.scale);
  if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
  if (canvas.height !== pixelHeight) canvas.height = pixelHeight;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('캔버스를 열 수 없습니다.');
  const scale = pixelWidth / width;
  context.setTransform(scale, 0, 0, pixelHeight / height, 0, 0);
  context.imageSmoothingQuality = 'high';

  const activeSlideIdx = options.slideIndex ?? state.activeSlideIndex;
  const activeSlide = state.slides[activeSlideIdx] ?? state.slides[0];

  const primaryImage =
    state.mode === 'slides' && activeSlide
      ? options.slideImages?.[activeSlide.id] ?? resolveSample(options.samples, activeSlide.sampleKey)
      : options.image ?? resolveSample(options.samples, 'dashboard');

  const recommendations = options.slideIndex !== undefined ? recommendColors(primaryImage) : options.recommendations ?? recommendColors(primaryImage);
  drawBackground(
    context,
    width,
    height,
    state.background,
    recommendations[state.background.recommendation],
    options.backdrop ?? null,
  );
  drawProgressiveBlur(context, state.effect.progressiveBlur);

  const inset = width * 0.083;
  const fontFamily = options.fontFamily ?? systemCardFont;

  const draftCopy =
    state.mode === 'slides' && activeSlide
      ? {
          ...state.copy,
          headline: activeSlide.headline,
          subline: activeSlide.subline,
          badge: activeSlide.badge,
        }
      : state.copy;

  const activeCopy = { ...draftCopy };
  if (activeCopy.autoColor) {
    const isDetailStrip = state.mode === 'single' && state.presetId === 'detail' && state.detailLayout === 'multi';
    const y = isDetailStrip || activeCopy.position === 'top' ? .1 : .9;
    const pixel = context.getImageData(Math.floor(pixelWidth / 2), Math.floor(pixelHeight * y), 1, 1).data;
    activeCopy.color = inkOn('#' + Array.from(pixel.slice(0, 3), n => n.toString(16).padStart(2, '0')).join(''));
  }
  const text = planCopy(context, activeCopy, width, inset, fontFamily);
  const copyTop = activeCopy.position === 'top';
  const roomForCopy = text.height ? text.height + width * 0.032 : 0;
  const marginY = Math.min(inset, height * 0.075);

  // 1) Multi-section Kmong/SmartStore detail strip
  if (state.mode === 'single' && state.presetId === 'detail' && state.detailLayout === 'multi') {
    const headerY = marginY;
    text.draw(headerY);

    let cursorY = headerY + roomForCopy + width * 0.015;
    const sections = state.detailSections;
    const availableH = Math.max(200, height - cursorY - marginY);
    const sectionGap = width * 0.048;
    const perSectionH = (availableH - sectionGap * (sections.length - 1)) / sections.length;

    const titleSize = width * 0.036;
    const captionSize = width * 0.024;

    sections.forEach((sec, idx) => {
      const secTop = cursorY + idx * (perSectionH + sectionGap);
      // Subtle divider line between sections
      if (idx > 0) {
        context.save();
        context.strokeStyle = 'rgba(37, 32, 29, 0.14)';
        context.lineWidth = 1.5;
        context.beginPath();
        context.moveTo(inset, secTop - sectionGap * 0.5);
        context.lineTo(width - inset, secTop - sectionGap * 0.5);
        context.stroke();
        context.restore();
      }

      // Section subheading + caption
      context.save();
      context.textBaseline = 'top';
      context.textAlign = activeCopy.align;
      const tx = activeCopy.align === 'left' ? inset : width / 2;
      context.fillStyle = activeCopy.color;
      context.font = `700 ${titleSize}px ${fontFamily}`;
      const titleText = fitText(context, sec.title.trim() || `0${idx + 1}. 핵심 화면`, width - inset * 2);
      context.fillText(titleText, tx, secTop);

      let textBlockH = titleSize * 1.45;
      if (sec.caption.trim()) {
        context.globalAlpha = 0.78;
        context.font = `400 ${captionSize}px ${fontFamily}`;
        const capText = fitText(context, sec.caption.trim(), width - inset * 2);
        context.fillText(capText, tx, secTop + titleSize * 1.38);
        textBlockH += captionSize * 1.65;
      }
      context.restore();

      const secImg = options.sectionImages?.[sec.id] ?? resolveSample(options.samples, sec.sampleKey);
      const frameSlotTop = secTop + textBlockH + width * 0.016;
      const frameSlotH = Math.max(80, secTop + perSectionH - frameSlotTop);
      drawFramedImage(
        context,
        width / 2,
        frameSlotTop + frameSlotH / 2,
        width - inset * 2,
        frameSlotH,
        state,
        secImg,
        fontFamily,
        scale,
        width,
        0,
      );
    });
  } else if (state.mode === 'compare') {
    // 2) Before / After 2-image comparison layout
    const slotTop = marginY + (copyTop ? roomForCopy : 0);
    const slotHeight = Math.max(120, height - marginY * 2 - roomForCopy);
    const beforeImg = options.beforeImage ?? resolveSample(options.samples, 'before');
    const afterImg = options.afterImage ?? resolveSample(options.samples, 'after');
    const isStack = state.compare.layout === 'stack';
    const pillFontSize = Math.max(14, width * 0.022);
    const pillHeight = pillFontSize * 1.95;
    const pillGap = width * 0.016;

    if (isStack) {
      const gap = width * 0.055;
      const itemH = (slotHeight - gap) / 2;
      const topSlotY = slotTop;
      const botSlotY = slotTop + itemH + gap;

      drawPillTag(context, state.compare.beforeLabel, width / 2, topSlotY, pillFontSize, fontFamily, 'rgba(37, 32, 29, 0.82)', '#ffffff');
      drawFramedImage(
        context,
        width / 2,
        topSlotY + pillHeight + pillGap + (itemH - pillHeight - pillGap) / 2,
        width - inset * 2,
        Math.max(80, itemH - pillHeight - pillGap),
        state,
        beforeImg,
        fontFamily,
        scale,
        width,
        0,
      );

      drawPillTag(context, state.compare.afterLabel, width / 2, botSlotY, pillFontSize, fontFamily, '#a83f2b', '#ffffff');
      drawFramedImage(
        context,
        width / 2,
        botSlotY + pillHeight + pillGap + (itemH - pillHeight - pillGap) / 2,
        width - inset * 2,
        Math.max(80, itemH - pillHeight - pillGap),
        state,
        afterImg,
        fontFamily,
        scale,
        width,
        0,
      );

      if (state.compare.showArrow) {
        const badgeR = width * 0.032;
        const midY = topSlotY + itemH + gap / 2;
        context.save();
        context.fillStyle = '#fffdfa';
        context.shadowColor = 'rgba(37, 32, 29, 0.18)';
        context.shadowBlur = 14;
        context.beginPath();
        context.arc(width / 2, midY, badgeR, 0, Math.PI * 2);
        context.fill();
        context.shadowBlur = 0;
        context.fillStyle = '#a83f2b';
        context.font = `700 ${badgeR * 1.1}px ${fontFamily}`;
        context.textAlign = 'center';
        context.textBaseline = 'middle';
        context.fillText('↓', width / 2, midY + 1);
        context.restore();
      }
    } else {
      const gap = width * 0.04;
      const colW = (width - inset * 2 - gap) / 2;
      const leftCx = inset + colW / 2;
      const rightCx = inset + colW + gap + colW / 2;
      const frameMaxH = Math.max(80, slotHeight - pillHeight - pillGap);
      const frameCy = slotTop + pillHeight + pillGap + frameMaxH / 2;

      drawPillTag(context, state.compare.beforeLabel, leftCx, slotTop, pillFontSize, fontFamily, 'rgba(37, 32, 29, 0.82)', '#ffffff');
      drawFramedImage(context, leftCx, frameCy, colW, frameMaxH, state, beforeImg, fontFamily, scale, width, 0);

      drawPillTag(context, state.compare.afterLabel, rightCx, slotTop, pillFontSize, fontFamily, '#a83f2b', '#ffffff');
      drawFramedImage(context, rightCx, frameCy, colW, frameMaxH, state, afterImg, fontFamily, scale, width, 0);

      if (state.compare.showArrow) {
        const badgeR = width * 0.026;
        context.save();
        context.fillStyle = '#fffdfa';
        context.shadowColor = 'rgba(37, 32, 29, 0.18)';
        context.shadowBlur = 14;
        context.beginPath();
        context.arc(width / 2, frameCy, badgeR, 0, Math.PI * 2);
        context.fill();
        context.shadowBlur = 0;
        context.fillStyle = '#a83f2b';
        context.font = `700 ${badgeR * 1.1}px ${fontFamily}`;
        context.textAlign = 'center';
        context.textBaseline = 'middle';
        context.fillText('→', width / 2, frameCy + 1);
        context.restore();
      }
    }

    text.draw(copyTop ? marginY : height - marginY - text.height);
  } else {
    // 3) Single card or Slides mode (individual slide)
    const slotTop = marginY + (copyTop ? roomForCopy : 0);
    const slotHeight = Math.max(1, height - marginY * 2 - roomForCopy);
    const rotation = (state.effect.tilt * Math.PI) / 180;
    drawFramedImage(
      context,
      width / 2,
      slotTop + slotHeight / 2,
      width - inset * 2,
      slotHeight,
      state,
      primaryImage,
      fontFamily,
      scale,
      width,
      rotation,
    );
    text.draw(copyTop ? marginY : height - marginY - text.height);

    // Optional slide pagination pill in Slides mode
    if (state.mode === 'slides' && state.showSlideNumber) {
      const label = `${activeSlideIdx + 1} / ${state.slides.length}`;
      const fs = Math.max(15, width * 0.022);
      const pillH = fs * 1.85;
      context.save();
      context.font = `700 ${fs}px ${fontFamily}`;
      const tw = context.measureText(label).width;
      const pw = tw + fs * 1.4;
      const px = width - inset - pw;
      const py = height - marginY * 0.65 - pillH * 0.5;
      context.fillStyle = 'rgba(37, 32, 29, 0.72)';
      context.fill(roundedBox(px, py, pw, pillH, pillH / 2));
      context.fillStyle = '#ffffff';
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.fillText(label, px + pw / 2, py + pillH / 2 + 1);
      context.restore();
    }
  }

  if (state.watermark || options.logo) {
    context.save();
    const mark = options.logo;
    const h = width * .037;
    const x = width * .018;
    const y = height - h - x;
    if (mark) {
      const factor = Math.min(h / mark.height, width * .15 / mark.width);
      context.drawImage(mark.source, x, y, mark.width * factor, mark.height * factor);
    }
    if (state.watermark) {
      context.font = '600 ' + (width * .017) + 'px ' + fontFamily;
      context.textBaseline = 'middle';
      const left = mark ? x + width * .16 : x;
      context.fillStyle = 'rgba(25,20,22,.78)';
      context.fill(roundedBox(left, y, width * .085, h, h * .3));
      context.fillStyle = '#fff';
      context.fillText('스냅카드', left + width * .012, y + h / 2);
    }
    context.restore();
  }

  if (options.preview && options.guides) {
    context.save();
    context.strokeStyle = '#fff';
    context.lineWidth = 2;
    context.setLineDash([8, 6]);
    context.strokeRect(inset, marginY, width - inset * 2, height - marginY * 2);
    context.restore();
  }
}
