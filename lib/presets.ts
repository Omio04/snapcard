export const PRESETS = [
  { id: 'threads', name: '스레드 · 인스타', ratio: '4:5', width: 1080, height: 1350 },
  { id: 'insta', name: '인스타 정사각', ratio: '1:1', width: 1080, height: 1080 },
  { id: 'detail', name: '크몽 · 스마트스토어', ratio: '상세', width: 860, height: 1100 },
  { id: 'wide', name: 'X · 랜딩', ratio: '16:9', width: 1600, height: 900 },
] as const;

export const DETAIL_WIDTHS = [780, 848, 860, 1000] as const;
export type DetailWidth = (typeof DETAIL_WIDTHS)[number];
export type PresetId = (typeof PRESETS)[number]['id'];
export type DetailLayout = 'auto' | 'multi';

export function getDimensions(
  presetId: PresetId,
  detailWidth: DetailWidth,
  options?: {
    detailLayout?: DetailLayout;
    sectionCount?: number;
    imageAspect?: number;
    mode?: 'single' | 'slides' | 'compare';
    compareLayout?: 'side' | 'stack';
  },
) {
  const preset = PRESETS.find(({ id }) => id === presetId)!;
  if (presetId !== 'detail') {
    return { width: preset.width, height: preset.height };
  }

  const width = detailWidth;
  const mode = options?.mode ?? 'single';

  if (mode === 'slides') return { width, height: Math.round(width * 1.28) };

  // Compare mode in detail preset: compact stacked or side-by-side height
  if (mode === 'compare') {
    const isStack = (options?.compareLayout ?? 'stack') === 'stack';
    const height = isStack ? Math.round(width * 1.56) : Math.round(width * 1.05);
    return { width, height };
  }

  // Multi-section detail strip (2~3 screenshots + subheadings)
  if (mode === 'single' && options?.detailLayout === 'multi') {
    const count = Math.min(3, Math.max(2, options.sectionCount ?? 2));
    const headerRoom = Math.round(width * 0.34);
    const perSection = Math.round(width * 0.78);
    const height = headerRoom + count * perSection + Math.round(width * 0.14);
    return { width, height };
  }

  // Auto-height compact detail card: tightly matches screenshot aspect ratio (no 70% dead space)
  const aspect = Math.min(2.2, Math.max(0.55, options?.imageAspect ?? 1.6));
  const inset = width * 0.083;
  const frameWidth = width - inset * 2;
  const estimatedFrameHeight = frameWidth / aspect;
  const copyAndMargins = Math.round(width * 0.44);
  const rawHeight = Math.round(estimatedFrameHeight + copyAndMargins);
  const height = Math.min(1420, Math.max(920, rawHeight));
  return { width, height };
}
