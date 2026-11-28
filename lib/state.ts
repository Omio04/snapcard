import type { DetailWidth, PresetId } from './presets';

export type BackgroundKind = 'recommended' | 'solid' | 'linear' | 'mesh' | 'image';
export type FrameKind = 'none' | 'browser' | 'phone';
export type BadgeStyle = 'pill' | 'highlight' | 'bubble' | 'tag';
export type StudioImage = { source: CanvasImageSource; width: number; height: number; name: string };

type Background = { kind: BackgroundKind; colors: string[]; angle: number; overlay: number; recommendation: number };
type Frame = { kind: FrameKind; tone: 'light' | 'dark'; radius: number; url: string };
type Effects = { shadow: number; progressiveBlur: number; tilt: number };
type Copy = {
  headline: string; subline: string; badge: string; badgeStyle: BadgeStyle;
  position: 'top' | 'bottom'; align: 'left' | 'center'; color: string; accent: string;
};

export type StudioState = {
  presetId: PresetId;
  detailWidth: DetailWidth;
  background: Background;
  frame: Frame;
  effect: Effects;
  copy: Copy;
};

type Action =
  | { type: 'selectPreset'; presetId: PresetId }
  | { type: 'selectDetailWidth'; width: DetailWidth }
  | { type: 'background'; patch: Partial<Background> }
  | { type: 'frame'; patch: Partial<Frame> }
  | { type: 'effect'; patch: Partial<Effects> }
  | { type: 'copy'; patch: Partial<Copy> };

export const initialState: StudioState = {
  presetId: 'threads',
  detailWidth: 860,
  background: { kind: 'recommended', colors: ['#f9e0c5', '#f0b9a0', '#d77d72'], angle: 135, overlay: 0.14, recommendation: 0 },
  frame: { kind: 'browser', tone: 'light', radius: 24, url: '' },
  effect: { shadow: 55, progressiveBlur: 40, tilt: 0 },
  copy: {
    headline: '한 장으로 전하는\n새로운 소식', subline: '나만의 스크린샷 카드', badge: 'NEW', badgeStyle: 'pill',
    position: 'top', align: 'center', color: '#281b24', accent: '#ffe7a8',
  },
};

export function studioReducer(state: StudioState, action: Action): StudioState {
  switch (action.type) {
    case 'selectPreset': return { ...state, presetId: action.presetId };
    case 'selectDetailWidth': return { ...state, detailWidth: action.width };
    case 'background': return { ...state, background: { ...state.background, ...action.patch } };
    case 'frame': return { ...state, frame: { ...state.frame, ...action.patch } };
    case 'effect': return { ...state, effect: { ...state.effect, ...action.patch } };
    case 'copy': return { ...state, copy: { ...state.copy, ...action.patch } };
  }
}
