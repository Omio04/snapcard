import type { Dispatch } from 'react';
import type { StudioAction, StudioState } from '../../lib/state';

export function CompareControls({ compare, dispatch }: {
  compare: StudioState['compare']; dispatch: Dispatch<StudioAction>;
}) {
  return <section className="compare-controls quick-edit" aria-label="전후 비교 설정">
    <div className="two-fields">
      <label>배치
        <select value={compare.layout} onChange={e => dispatch({ type: 'compare', patch: { layout: e.target.value === 'side' ? 'side' : 'stack' } })}>
          <option value="stack">위아래</option><option value="side">좌우</option>
        </select>
      </label>
      <label>라벨 언어
        <select value={compare.language} onChange={e => dispatch({ type: 'compare', patch: { language: e.target.value === 'en' ? 'en' : 'ko' } })}>
          <option value="ko">한국어</option><option value="en">English</option>
        </select>
      </label>
    </div>
    <div className="two-fields">
      <label>전 라벨<input value={compare.beforeLabel} maxLength={24} onChange={e => dispatch({ type: 'compare', patch: { beforeLabel: e.target.value } })} /></label>
      <label>후 라벨<input value={compare.afterLabel} maxLength={24} onChange={e => dispatch({ type: 'compare', patch: { afterLabel: e.target.value } })} /></label>
    </div>
    <label><input type="checkbox" checked={compare.showArrow} onChange={e => dispatch({ type: 'compare', patch: { showArrow: e.target.checked } })} /> 화살표 표시</label>
  </section>;
}
