import type { DetailLayout, DetailWidth, PresetId } from './presets';

export type BackgroundKind = 'recommended' | 'solid' | 'linear' | 'mesh' | 'image';
export type FrameKind = 'none' | 'browser' | 'phone';
export type BadgeStyle = 'pill' | 'highlight' | 'bubble' | 'tag';
export type StudioMode = 'single' | 'slides' | 'compare';
export type StudioImage = { source: CanvasImageSource; width: number; height: number; name: string };

type Background = { kind: BackgroundKind; colors: string[]; angle: number; overlay: number; recommendation: number };
type Frame = { kind: FrameKind; tone: 'light' | 'dark'; radius: number; url: string; fit: 'contain' | 'cover' };
type Effects = { shadow: number; progressiveBlur: number; tilt: number };
type Copy = {
  headline: string; subline: string; badge: string; badgeStyle: BadgeStyle;
  position: 'top' | 'bottom'; align: 'left' | 'center'; color: string; accent: string; size: number; autoColor: boolean;
};

export type DetailSection = {
  id: string;
  title: string;
  caption: string;
  sampleKey: 'dashboard' | 'before' | 'after';
};

export type SlideItem = {
  id: string;
  headline: string;
  subline: string;
  badge: string;
  sampleKey: 'dashboard' | 'before' | 'after';
};

export const comparisonLabels = {
  ko: { beforeLabel: '개선 전', afterLabel: '개선 후' },
  en: { beforeLabel: 'Before', afterLabel: 'After' },
} as const;

export type CompareImagePosition = { zoom: number; x: number; y: number };

export const defaultCompareImagePosition: CompareImagePosition = { zoom: 100, x: 0, y: 0 };

export type CompareConfig = {
  beforePosition: CompareImagePosition;
  afterPosition: CompareImagePosition;
  language: keyof typeof comparisonLabels;
  layout: 'side' | 'stack';
  beforeLabel: string;
  afterLabel: string;
  showArrow: boolean;
};

export type StudioState = {
  personal: boolean;
  watermark: boolean;
  mode: StudioMode;
  presetId: PresetId;
  detailWidth: DetailWidth;
  detailLayout: DetailLayout;
  detailSections: DetailSection[];
  slides: SlideItem[];
  activeSlideIndex: number;
  showSlideNumber: boolean;
  compare: CompareConfig;
  background: Background;
  frame: Frame;
  effect: Effects;
  copy: Copy;
};

export type StudioAction =
  | { type: 'replace'; value: StudioState }
  | { type: 'personal' }
  | { type: 'watermark'; enabled: boolean }
  | { type: 'applyStyle'; presetId: PresetId; colors: string[] }
  | { type: 'setMode'; mode: StudioMode }
  | { type: 'selectPreset'; presetId: PresetId }
  | { type: 'selectDetailWidth'; width: DetailWidth }
  | { type: 'setDetailLayout'; layout: DetailLayout }
  | { type: 'updateDetailSection'; id: string; patch: Partial<DetailSection> }
  | { type: 'addDetailSection' }
  | { type: 'removeDetailSection'; id: string }
  | { type: 'selectSlide'; index: number }
  | { type: 'addSlide' }
  | { type: 'removeSlide'; index: number }
  | { type: 'updateActiveSlide'; patch: Partial<SlideItem> }
  | { type: 'setShowSlideNumber'; show: boolean }
  | { type: 'compare'; patch: Partial<CompareConfig> }
  | { type: 'background'; patch: Partial<Background> }
  | { type: 'frame'; patch: Partial<Frame> }
  | { type: 'effect'; patch: Partial<Effects> }
  | { type: 'copy'; patch: Partial<Copy> };

export const initialDetailSections: DetailSection[] = [
  {
    id: 'sec-1',
    title: '01. 오늘 매출과 주문을 한 화면에서',
    caption: '스마트스토어·크몽 결제 건수와 전환율을 실시간으로 집계합니다.',
    sampleKey: 'dashboard',
  },
  {
    id: 'sec-2',
    title: '02. 중복·오류 없는 원클릭 송장 발행',
    caption: '수기 엑셀 작업 42분을 3분으로 줄이고 누락을 자동으로 걸러냅니다.',
    sampleKey: 'after',
  },
];

export const initialSlides: SlideItem[] = [
  {
    id: 'slide-1',
    headline: '매출·주문 현황을\n한눈에 확인하세요',
    subline: '스마트스토어 · 크몽 통합 대시보드',
    badge: '01 핵심 요약',
    sampleKey: 'dashboard',
  },
  {
    id: 'slide-2',
    headline: '매일 42분 걸리던\n수기 엑셀 정산 끝',
    subline: '수식 오류 · 중복 송장 때문에 고생하셨다면',
    badge: '02 기존 문제',
    sampleKey: 'before',
  },
  {
    id: 'slide-3',
    headline: '클릭 한 번으로\n3분 만에 출고 완료',
    subline: '4개 채널 자동 취합 · 오류 0건 검수',
    badge: '03 자동화 결과',
    sampleKey: 'after',
  },
];

export const initialState: StudioState = {
  personal: false,
  watermark: false,
  mode: 'single',
  presetId: 'threads',
  detailWidth: 860,
  detailLayout: 'auto',
  detailSections: initialDetailSections,
  slides: initialSlides,
  activeSlideIndex: 0,
  showSlideNumber: true,
  compare: {
    language: 'ko',
    layout: 'side',
    beforeLabel: '개선 전 · 수기 엑셀',
    afterLabel: '개선 후 · 자동 처리',
    showArrow: true,
    beforePosition: defaultCompareImagePosition,
    afterPosition: defaultCompareImagePosition,
  },
  background: { kind: 'recommended', colors: ['#f9e0c5', '#f0b9a0', '#d77d72'], angle: 135, overlay: 0.14, recommendation: 0 },
  frame: { kind: 'browser', tone: 'light', radius: 24, url: 'sellerboard.kr/dashboard', fit: 'contain' },
  effect: { shadow: 55, progressiveBlur: 40, tilt: 0 },
  copy: {
    headline: '상세페이지 클릭률을 바꾸는\n한 장의 스크린샷',
    subline: '크몽 · 스마트스토어 · 스레드 규격 자동 완성',
    badge: '한국어 예제',
    badgeStyle: 'pill',
    position: 'top',
    align: 'center',
    color: '#281b24',
    accent: '#ffe7a8', size: 100, autoColor: true,
  },
};

export function studioReducer(state: StudioState, action: StudioAction): StudioState {
  switch (action.type) {
    case 'replace': return action.value;
    case 'applyStyle': return { ...state, presetId: action.presetId, background: { ...state.background, kind: 'mesh', colors: action.colors }, copy: { ...state.copy, autoColor: true } };
    case 'watermark': return { ...state, watermark: action.enabled };
    case 'personal': {
      if (state.personal) return state;
      const clear = (value: string, sample?: string) => value === sample ? '' : value;
      return {
        ...state,
        personal: true,
        frame: { ...state.frame, url: clear(state.frame.url, initialState.frame.url) },
        copy: { ...state.copy,
          headline: clear(state.copy.headline, initialState.copy.headline),
          subline: clear(state.copy.subline, initialState.copy.subline),
          badge: clear(state.copy.badge, initialState.copy.badge),
        },
        compare: { ...state.compare,
          beforeLabel: clear(state.compare.beforeLabel, initialState.compare.beforeLabel) || '개선 전',
          afterLabel: clear(state.compare.afterLabel, initialState.compare.afterLabel) || '개선 후',
        },
        slides: state.slides.map(slide => {
          const sample = initialSlides.find(item => item.id === slide.id);
          return { ...slide, headline: sample ? clear(slide.headline, sample.headline) : '', subline: sample ? clear(slide.subline, sample.subline) : '', badge: sample ? clear(slide.badge, sample.badge) : '' };
        }),
        detailSections: state.detailSections.map(section => {
          const sample = initialDetailSections.find(item => item.id === section.id);
          return { ...section, title: sample ? clear(section.title, sample.title) : '', caption: sample ? clear(section.caption, sample.caption) : '' };
        }),
      };
    }
    case 'setMode': {
      const nextCompareLayout =
        action.mode === 'compare' && state.presetId === 'detail' ? 'stack' : state.compare.layout;
      return {
        ...state,
        mode: action.mode,
        compare: { ...state.compare, layout: nextCompareLayout },
      };
    }
    case 'selectPreset': {
      const nextCompareLayout =
        action.presetId === 'detail' ? 'stack' : action.presetId === 'wide' ? 'side' : state.compare.layout;
      return {
        ...state,
        presetId: action.presetId,
        compare: { ...state.compare, layout: nextCompareLayout },
      };
    }
    case 'selectDetailWidth':
      return { ...state, detailWidth: action.width };
    case 'setDetailLayout':
      return { ...state, detailLayout: action.layout };
    case 'updateDetailSection':
      return {
        ...state,
        detailSections: state.detailSections.map((sec) =>
          sec.id === action.id ? { ...sec, ...action.patch } : sec,
        ),
      };
    case 'addDetailSection': {
      if (state.detailSections.length >= 3) return state;
      const num = state.detailSections.length + 1;
      const newSection: DetailSection = {
        id: `sec-${Date.now()}`,
        title: `0${num}. 기존 수기 작업과 비교해 보세요`,
        caption: '복잡한 엑셀 정리 없이 핵심 지표만 깔끔하게 보여줍니다.',
        sampleKey: 'before',
      };
      return { ...state, detailSections: [...state.detailSections, state.personal ? { ...newSection, title: '', caption: '' } : newSection] };
    }
    case 'removeDetailSection': {
      if (state.detailSections.length <= 2) return state;
      return {
        ...state,
        detailSections: state.detailSections.filter((sec) => sec.id !== action.id),
      };
    }
    case 'selectSlide':
      return {
        ...state,
        activeSlideIndex: Math.min(state.slides.length - 1, Math.max(0, action.index)),
      };
    case 'addSlide': {
      if (state.slides.length >= 4) return state;
      const num = state.slides.length + 1;
      const nextSlide: SlideItem = {
        id: `slide-${Date.now()}`,
        headline: `핵심 포인트 0${num}\n직접 입력해 보세요`,
        subline: '슬라이드마다 다른 스크린샷과 문구를 넣을 수 있어요',
        badge: `0${num} 추가 슬라이드`,
        sampleKey: 'dashboard',
      };
      const slides = [...state.slides, state.personal ? { ...nextSlide, headline: '', subline: '', badge: '' } : nextSlide];
      return { ...state, slides, activeSlideIndex: slides.length - 1 };
    }
    case 'removeSlide': {
      if (state.slides.length <= 2) return state;
      if (action.index < 0 || action.index >= state.slides.length) return state;
      const slides = state.slides.filter((_, idx) => idx !== action.index);
      const activeSlideIndex = Math.min(state.activeSlideIndex - Number(action.index < state.activeSlideIndex), slides.length - 1);
      return { ...state, slides, activeSlideIndex };
    }
    case 'updateActiveSlide':
      return {
        ...state,
        slides: state.slides.map((slide, idx) =>
          idx === state.activeSlideIndex ? { ...slide, ...action.patch } : slide,
        ),
      };
    case 'setShowSlideNumber':
      return { ...state, showSlideNumber: action.show };
    case 'compare': {
      const previousLabels = comparisonLabels[state.compare.language];
      const nextLabels = action.patch.language && comparisonLabels[action.patch.language];
      const beforeLabel = nextLabels && (state.compare.beforeLabel === previousLabels.beforeLabel || state.compare.beforeLabel === initialState.compare.beforeLabel)
        ? nextLabels.beforeLabel : state.compare.beforeLabel;
      const afterLabel = nextLabels && (state.compare.afterLabel === previousLabels.afterLabel || state.compare.afterLabel === initialState.compare.afterLabel)
        ? nextLabels.afterLabel : state.compare.afterLabel;
      return { ...state, compare: { ...state.compare, beforeLabel, afterLabel, ...action.patch } };
    }
    case 'background':
      return { ...state, background: { ...state.background, ...action.patch } };
    case 'frame':
      return { ...state, frame: { ...state.frame, ...action.patch } };
    case 'effect':
      return { ...state, effect: { ...state.effect, ...action.patch } };
    case 'copy':
      return { ...state, copy: { ...state.copy, ...action.patch } };
  }
}
