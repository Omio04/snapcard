import type { Dispatch } from 'react';
import { DETAIL_WIDTHS, getDimensions, PRESETS } from '../../lib/presets';
import type { StudioAction, StudioMode, StudioState } from '../../lib/state';

type Props = {
  state: StudioState;
  dispatch: Dispatch<StudioAction>;
  onModeChange: (mode: StudioMode) => void;
  onPresetChange: (presetId: StudioState['presetId']) => void;
  sectionImageNames: Record<string, string | undefined>;
  onUploadSectionImage: (sectionId: string, file: File) => void;
};

const MODES: { id: StudioMode; label: string; desc: string }[] = [
  { id: 'single', label: '단일 카드', desc: '1장 · 상세 멀티' },
  { id: 'slides', label: '카드뉴스', desc: '2~4장 ZIP' },
  { id: 'compare', label: '전/후 비교', desc: '2장 나란히' },
];

export function PresetSelector({
  state,
  dispatch,
  onModeChange,
  onPresetChange,
  sectionImageNames,
  onUploadSectionImage,
}: Props) {
  return (
    <section className="formats" aria-labelledby="format-heading">
      <h2 id="format-heading">이미지 규격</h2>
      <div className="format-grid" role="group" aria-label="플랫폼 프리셋">
        {PRESETS.map((preset) => {
          const dims = getDimensions(preset.id, state.detailWidth, {
            detailLayout: state.detailLayout,
            sectionCount: state.detailSections.length,
            mode: state.mode,
            compareLayout: state.compare.layout,
          });
          const labelDim =
            preset.id === 'detail' && state.mode === 'single' && state.detailLayout === 'auto'
              ? `${dims.width} × 자동(~${dims.height}) px`
              : `${dims.width} × ${dims.height} px`;
          return (
            <button
              key={preset.id}
              className="format"
              type="button"
              aria-pressed={state.presetId === preset.id}
              onClick={() => onPresetChange(preset.id)}
            >
              <span className="format-ratio">{preset.ratio}</span>
              <span className="format-text">
                <strong>{preset.name}</strong>
                <span>{labelDim}</span>
              </span>
            </button>
          );
        })}
      </div>

      <details className="mode-block">
        <summary>제작 모드 · {MODES.find(mode => mode.id === state.mode)?.label}</summary>
        <div className="mode-grid" role="group" aria-label="카드 제작 모드">
          {MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              className="mode-btn"
              aria-pressed={state.mode === m.id}
              onClick={() => onModeChange(m.id)}
            >
              <strong>{m.label}</strong>
              <span>{m.desc}</span>
            </button>
          ))}
        </div>
      </details>

      {state.presetId === 'detail' && (
        <>
          <fieldset className="detail-width">
            <legend>상세페이지 너비</legend>
            {DETAIL_WIDTHS.map((width) => (
              <button
                key={width}
                type="button"
                aria-pressed={state.detailWidth === width}
                onClick={() => dispatch({ type: 'selectDetailWidth', width })}
              >
                {width} px
              </button>
            ))}
          </fieldset>

          {state.mode === 'single' && (
            <fieldset className="detail-layout">
              <legend>상세 세로 구성 (여백 해결)</legend>
              <div className="two-fields">
                <button
                  type="button"
                  aria-pressed={state.detailLayout === 'auto'}
                  onClick={() => dispatch({ type: 'setDetailLayout', layout: 'auto' })}
                >
                  자동 높이 맞춤
                </button>
                <button
                  type="button"
                  aria-pressed={state.detailLayout === 'multi'}
                  onClick={() => dispatch({ type: 'setDetailLayout', layout: 'multi' })}
                >
                  멀티 섹션 ({state.detailSections.length}장)
                </button>
              </div>
            </fieldset>
          )}

          {state.mode === 'single' && state.detailLayout === 'multi' && (
            <div className="section-editor">
              <div className="section-editor-head">
                <span>세로 섹션 구성 (2~3장 + 소제목)</span>
                {state.detailSections.length < 3 && (
                  <button
                    type="button"
                    className="mini-btn"
                    onClick={() => dispatch({ type: 'addDetailSection' })}
                  >
                    + 섹션 추가
                  </button>
                )}
              </div>
              {state.detailSections.map((sec, idx) => (
                <div key={sec.id} className="section-card">
                  <div className="section-card-top">
                    <strong>섹션 {idx + 1}</strong>
                    {state.detailSections.length > 2 && (
                      <button
                        type="button"
                        className="mini-btn danger"
                        onClick={() => dispatch({ type: 'removeDetailSection', id: sec.id })}
                      >
                        삭제
                      </button>
                    )}
                  </div>
                  <input
                    type="text"
                    value={sec.title}
                    maxLength={60}
                    placeholder="중간 소제목"
                    onChange={(e) =>
                      dispatch({ type: 'updateDetailSection', id: sec.id, patch: { title: e.target.value } })
                    }
                  />
                  <input
                    type="text"
                    value={sec.caption}
                    maxLength={90}
                    placeholder="한 줄 설명 (선택)"
                    onChange={(e) =>
                      dispatch({ type: 'updateDetailSection', id: sec.id, patch: { caption: e.target.value } })
                    }
                  />
                  <label className="section-file">
                    <span>{sectionImageNames[sec.id] || (state.personal ? '예제 남음 · 스크린샷 선택' : '이 섹션 스크린샷 바꾸기')}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif,image/bmp,image/avif"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) onUploadSectionImage(sec.id, file);
                        e.target.value = '';
                      }}
                    />
                  </label>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </section>
  );
}
