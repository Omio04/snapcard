import type { RenderOptions } from './render/renderCard';
import type { StudioState } from './state';

export function sectionMode(state: StudioState) {
  return state.mode === 'single' && state.presetId === 'detail' && state.detailLayout === 'multi';
}

export function outputSlots(state: StudioState, activeOnly = false) {
  if (state.mode === 'compare') return ['before', 'after'];
  if (state.mode === 'slides') {
    const slides = state.slides;
    return activeOnly ? slides.slice(state.activeSlideIndex, state.activeSlideIndex + 1).map(slide => slide.id) : slides.map(slide => slide.id);
  }
  return sectionMode(state) ? state.detailSections.map(section => section.id) : ['main'];
}

type OutputMedia = Omit<RenderOptions, 'scale'>;

export function missingOutputSlots(state: StudioState, media: OutputMedia, activeOnly = false) {
  const slots = outputSlots(state, activeOnly);
  return slots.filter(key => {
    if (state.mode === 'compare') return key === 'before'
      ? !media.beforeImage && (state.personal || !media.samples.before)
      : !media.afterImage && (state.personal || !media.samples.after);
    if (state.mode === 'slides') {
      const slide = state.slides.find(item => item.id === key)!;
      return !media.slideImages?.[key] && (state.personal || !media.samples[slide.sampleKey]);
    }
    if (sectionMode(state)) {
      const section = state.detailSections.find(item => item.id === key)!;
      return !media.sectionImages?.[key] && (state.personal || !media.samples[section.sampleKey]);
    }
    return !media.image && (state.personal || !media.samples.dashboard);
  });
}
