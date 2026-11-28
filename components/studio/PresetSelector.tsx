import type { Dispatch } from 'react';
import { DETAIL_WIDTHS, PRESETS } from '../../lib/presets';
import { studioReducer, type StudioState } from '../../lib/state';

type Props = { state: StudioState; dispatch: Dispatch<Parameters<typeof studioReducer>[1]> };

export function PresetSelector({ state, dispatch }: Props) {
  return (
    <section className="formats" aria-labelledby="format-heading">
      <h2 id="format-heading">이미지 규격</h2>
      <div className="format-grid" role="group" aria-label="플랫폼 프리셋">
        {PRESETS.map((preset) => {
          const width = preset.id === 'detail' ? state.detailWidth : preset.width;
          return (
            <button
              key={preset.id}
              className="format"
              type="button"
              aria-pressed={state.presetId === preset.id}
              onClick={() => dispatch({ type: 'selectPreset', presetId: preset.id })}
            >
              <span className="format-ratio">{preset.ratio}</span>
              <span className="format-text">
                <strong>{preset.name}</strong>
                <span>{width} × {preset.height} px</span>
              </span>
            </button>
          );
        })}
      </div>
      {state.presetId === 'detail' && (
        <fieldset className="detail-width">
          <legend>상세페이지 너비</legend>
          {DETAIL_WIDTHS.map((width) => (
            <button
              key={width}
              type="button"
              aria-pressed={state.detailWidth === width}
              onClick={() => dispatch({ type: 'selectDetailWidth', width })}
            >{width} px</button>
          ))}
        </fieldset>
      )}
    </section>
  );
}
