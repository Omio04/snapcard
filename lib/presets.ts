export const PRESETS = [
  { id: 'threads', name: '스레드 · 인스타', ratio: '4:5', width: 1080, height: 1350 },
  { id: 'insta', name: '인스타 정사각', ratio: '1:1', width: 1080, height: 1080 },
  { id: 'detail', name: '크몽 · 스마트스토어', ratio: '상세', width: 860, height: 2000 },
  { id: 'wide', name: 'X · 랜딩', ratio: '16:9', width: 1600, height: 900 },
] as const;

export const DETAIL_WIDTHS = [780, 848, 860, 1000] as const;
export type DetailWidth = (typeof DETAIL_WIDTHS)[number];
export type PresetId = (typeof PRESETS)[number]['id'];

export function getDimensions(presetId: PresetId, detailWidth: DetailWidth) {
  const preset = PRESETS.find(({ id }) => id === presetId)!;
  return {
    width: presetId === 'detail' ? detailWidth : preset.width,
    height: preset.height,
  };
}
