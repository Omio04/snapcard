import type { Dispatch } from 'react';
import { defaultCompareImagePosition, type CompareImagePosition, type StudioAction, type StudioState } from '../../lib/state';

const positionFields = [
  { key: 'zoom', label: '확대율', min: 25, max: 400 },
  { key: 'x', label: '가로 위치', min: -100, max: 100 },
  { key: 'y', label: '세로 위치', min: -100, max: 100 },
] as const;

function ImagePositionControls({ label, position, onChange }: {
  label: string; position: CompareImagePosition; onChange: (position: CompareImagePosition) => void;
}) {
  return <fieldset className="compare-image-position">
    <legend>{label}</legend>
    {positionFields.map(({ key, label: fieldLabel, min, max }) => (
      <label className="slider" key={key}>
        <span>{fieldLabel} <span aria-hidden="true">{position[key]}%</span></span>
        <input type="range" aria-label={`${label} ${fieldLabel}`} min={min} max={max}
          value={position[key]} onChange={event => onChange({ ...position, [key]: event.target.valueAsNumber })} />
      </label>
    ))}
    <button type="button" aria-label={`${label} 위치 초기화`}
      disabled={position.zoom === 100 && position.x === 0 && position.y === 0}
      onClick={() => onChange(defaultCompareImagePosition)}>초기화</button>
  </fieldset>;
}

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
    <details className="compare-alignment">
      <summary>이미지 크기·위치 맞추기</summary>
      <p>같은 버튼이나 제목이 프레임 안에서 같은 크기와 위치에 오도록 맞추세요.</p>
      <div className="two-fields">
        <ImagePositionControls label="개선 전 이미지" position={compare.beforePosition ?? defaultCompareImagePosition}
          onChange={beforePosition => dispatch({ type: 'compare', patch: { beforePosition } })} />
        <ImagePositionControls label="개선 후 이미지" position={compare.afterPosition ?? defaultCompareImagePosition}
          onChange={afterPosition => dispatch({ type: 'compare', patch: { afterPosition } })} />
      </div>
    </details>
    <label><input type="checkbox" checked={compare.showArrow} onChange={e => dispatch({ type: 'compare', patch: { showArrow: e.target.checked } })} /> 화살표 표시</label>
  </section>;
}
