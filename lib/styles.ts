import { initialState, type StudioState } from './state';

export const templates = [
  { name: '크몽 상세컷', preset: 'detail', colors: ['#fff0e7', '#f2d2c6', '#fffaf7'] },
  { name: '스레드 후기', preset: 'threads', colors: ['#e0ede6', '#b9d5ca', '#fcf8e9'] },
  { name: '출시 공지', preset: 'wide', colors: ['#253949', '#405c79', '#17252e'] },
] as const;

export function exportStyle(state: StudioState) {
  const colors = state.background.colors.join(',');
  const url = new URL(location.pathname, location.origin);
  url.search = new URLSearchParams({
    colors, preset: state.presetId, frame: state.frame.kind, fit: state.frame.fit,
    background: state.background.kind === 'image' || state.background.kind === 'recommended' ? 'mesh' : state.background.kind, angle: String(state.background.angle),
    autoColor: state.copy.autoColor ? '1' : '0', ink: state.copy.color, accent: state.copy.accent,
    size: String(state.copy.size), watermark: state.watermark ? '1' : '0',
  }).toString();
  return url.toString();
}

export function applySharedStyle(state: StudioState): StudioState {
  const params = new URLSearchParams(location.search);
  const colors = params.get('colors')?.split(',');
  if (colors?.length !== 3 || !colors.every(color => /^#[\da-f]{6}$/i.test(color))) return state;
  const preset = params.get('preset');
  const frame = params.get('frame');
  const fit = params.get('fit');
  const size = Number(params.get('size'));
  const background = params.get('background');
  const angle = Number(params.get('angle'));
  const ink = params.get('ink');
  const accent = params.get('accent');
  const hex = /^#[0-9a-f]{6}$/i;
  return {
    ...state,
    presetId: preset === 'threads' || preset === 'insta' || preset === 'detail' || preset === 'wide' ? preset : state.presetId,
    background: { ...initialState.background,
      kind: background === 'solid' || background === 'linear' || background === 'recommended' ? background : 'mesh',
      angle: Number.isFinite(angle) && angle >= 0 && angle <= 360 ? angle : 135, colors },
    frame: { ...state.frame, kind: frame === 'none' || frame === 'phone' || frame === 'browser' ? frame : state.frame.kind, fit: fit === 'cover' ? 'cover' : 'contain' },
    copy: { ...state.copy, size: size >= 45 && size <= 145 ? size : state.copy.size,
      autoColor: params.get('autoColor') !== '0',
      color: ink && hex.test(ink) ? ink : state.copy.color,
      accent: accent && hex.test(accent) ? accent : state.copy.accent },
    watermark: params.get('watermark') === '1',
  };
}
