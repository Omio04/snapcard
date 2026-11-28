import { useState, type Dispatch } from 'react';
import type { BackgroundKind, BadgeStyle, FrameKind, StudioAction, StudioState } from '../../lib/state';

const tabs = [['background', '배경'], ['frame', '프레임'], ['effects', '효과'], ['copy', '문구']] as const;
const backgrounds: [BackgroundKind, string][] = [['recommended', '색상 추천'], ['solid', '단색'], ['linear', '그라데이션'], ['mesh', '메쉬'], ['image', '이미지']];
const frames: [FrameKind, string][] = [['none', '없음'], ['browser', '브라우저'], ['phone', '스마트폰']];
const badges: [BadgeStyle, string][] = [['pill', '알약'], ['highlight', '형광펜'], ['bubble', '말풍선'], ['tag', '태그']];

function Slider({ label, value, min = 0, max, suffix = '', onChange }: {
  label: string; value: number; min?: number; max: number; suffix?: string; onChange: (value: number) => void;
}) {
  return (
    <label className="slider">
      <span>{label} <span aria-hidden="true">{value}{suffix}</span></span>
      <input type="range" aria-label={label} min={min} max={max} value={value} onChange={(event) => onChange(event.target.valueAsNumber)} />
    </label>
  );
}

export function ControlPanel({ state, dispatch, recommendations, backdropName, onBackdrop, guides, onGuides }: {
  state: StudioState; dispatch: Dispatch<StudioAction>; recommendations: string[][];
  backdropName?: string; onBackdrop: (file: File) => void; guides: boolean; onGuides: (value: boolean) => void;
}) {
  const [active, setActive] = useState<typeof tabs[number][0]>('copy');
  const { background, frame, effect, copy, compare } = state;
  const activeSlide = state.slides[state.activeSlideIndex];
  const isSlides = state.mode === 'slides' && Boolean(activeSlide);

  const headlineValue = isSlides ? activeSlide.headline : copy.headline;
  const sublineValue = isSlides ? activeSlide.subline : copy.subline;
  const badgeValue = isSlides ? activeSlide.badge : copy.badge;

  return (
    <section className="controls" aria-label="카드 편집">
      <div className="control-nav" role="group" aria-label="편집 항목">
        {tabs.map(([id, label]) => (
          <button key={id} type="button" aria-pressed={active === id} onClick={() => setActive(id)}>
            {label}
          </button>
        ))}
      </div>
      <div className="control-body">
        {active === 'background' && (
          <>
            <label>
              배경 유형
              <select value={background.kind} onChange={(event) => dispatch({ type: 'background', patch: { kind: event.target.value as BackgroundKind } })}>
                {backgrounds.map(([kind, label]) => <option key={kind} value={kind}>{label}</option>)}
              </select>
            </label>
            {background.kind === 'recommended' && (
              <div className="recommendations" role="group" aria-label="추천 배경 네 가지">
                {recommendations.map((palette, i) => (
                  <button
                    key={i}
                    type="button"
                    title={`추천 배경 ${i + 1}`}
                    aria-label={`추천 배경 ${i + 1}`}
                    aria-pressed={i === background.recommendation}
                    style={{ background: `linear-gradient(135deg,${palette.join(',')})` }}
                    onClick={() => dispatch({ type: 'background', patch: { recommendation: i } })}
                  />
                ))}
              </div>
            )}
            {background.kind !== 'recommended' && background.kind !== 'image' && (
              <div className="color-row">
                {background.colors.slice(0, background.kind === 'solid' ? 1 : 3).map((color, i) => (
                  <label key={i}>
                    색상 {i + 1}
                    <input
                      type="color"
                      value={color}
                      onChange={(event) => {
                        const colors = background.colors.map((current, index) => (i === index ? event.target.value : current));
                        dispatch({ type: 'background', patch: { colors } });
                      }}
                    />
                  </label>
                ))}
              </div>
            )}
            {background.kind === 'linear' && (
              <Slider label="방향" value={background.angle} max={360} suffix="°" onChange={(angle) => dispatch({ type: 'background', patch: { angle } })} />
            )}
            {background.kind === 'image' && (
              <>
                <label>
                  배경 이미지{backdropName ? <span className="filename">{backdropName}</span> : null}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif,image/bmp,image/avif"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (file) onBackdrop(file);
                      event.target.value = '';
                    }}
                  />
                </label>
                <Slider label="어둡기" value={Math.round(background.overlay * 100)} max={60} suffix="%" onChange={(overlay) => dispatch({ type: 'background', patch: { overlay: overlay / 100 } })} />
              </>
            )}
          </>
        )}

        {active === 'frame' && (
          <>
            <label>
              프레임 종류
              <select value={frame.kind} onChange={(event) => dispatch({ type: 'frame', patch: { kind: event.target.value as FrameKind } })}>
                {frames.map(([kind, label]) => <option key={kind} value={kind}>{label}</option>)}
              </select>
            </label>
            <label>스크린샷 맞춤
              <select value={frame.fit} onChange={(event) => dispatch({ type: 'frame', patch: { fit: event.target.value as typeof frame.fit } })}>
                <option value="contain">전체 보기</option>
                <option value="cover">꽉 채우기</option>
              </select>
            </label>
            {frame.kind !== 'none' && (
              <label>
                프레임 색
                <select value={frame.tone} onChange={(event) => dispatch({ type: 'frame', patch: { tone: event.target.value as typeof frame.tone } })}>
                  <option value="light">밝게</option>
                  <option value="dark">어둡게</option>
                </select>
              </label>
            )}
            {frame.kind === 'browser' && (
              <label>
                주소창 문구
                <input value={frame.url} maxLength={90} placeholder="예: sellerboard.kr" onChange={(event) => dispatch({ type: 'frame', patch: { url: event.target.value } })} />
              </label>
            )}
            <Slider label="모서리 라운드" value={frame.radius} max={64} onChange={(radius) => dispatch({ type: 'frame', patch: { radius } })} />
          </>
        )}

        {active === 'effects' && (
          <>
            <Slider label="그림자" value={effect.shadow} max={100} onChange={(shadow) => dispatch({ type: 'effect', patch: { shadow } })} />
            <Slider label="가장자리 블러" value={effect.progressiveBlur} max={100} onChange={(progressiveBlur) => dispatch({ type: 'effect', patch: { progressiveBlur } })} />
            {state.mode !== 'compare' && (
              <Slider label="기울기" value={effect.tilt} min={-8} max={8} suffix="°" onChange={(tilt) => dispatch({ type: 'effect', patch: { tilt } })} />
            )}
            <label className="check-control">
              <input type="checkbox" checked={guides} onChange={(event) => onGuides(event.target.checked)} /> 안전영역 표시
            </label>
            {state.mode === 'slides' && (
              <label className="check-control">
                <input
                  type="checkbox"
                  checked={state.showSlideNumber}
                  onChange={(event) => dispatch({ type: 'setShowSlideNumber', show: event.target.checked })}
                />
                슬라이드 번호 표시 (1 / {state.slides.length})
              </label>
            )}
          </>
        )}

        {active === 'copy' && (
          <>
            <Slider label="제목 크기" value={copy.size} min={45} max={145} suffix="%" onChange={(size) => dispatch({ type: 'copy', patch: { size } })} />
            <label className="check-control">
              <input type="checkbox" checked={copy.autoColor} onChange={(event) => dispatch({ type: 'copy', patch: { autoColor: event.target.checked } })} /> 배경에 맞춰 글자 색 자동 조정
            </label>
            {isSlides && (
              <div className="slide-editing-banner">
                현재 <strong>슬라이드 {state.activeSlideIndex + 1}</strong>의 문구를 편집 중이에요
              </div>
            )}

            {state.mode === 'compare' && (
              <div className="compare-controls">
                <div className="two-fields">
                  <label>
                    비교 배치
                    <select
                      value={compare.layout}
                      onChange={(e) => dispatch({ type: 'compare', patch: { layout: e.target.value as 'side' | 'stack' } })}
                    >
                      <option value="side">좌우 나란히</option>
                      <option value="stack">상하 세로</option>
                    </select>
                  </label>
                  <label className="check-control" style={{ alignSelf: 'end' }}>
                    <input
                      type="checkbox"
                      checked={compare.showArrow}
                      onChange={(e) => dispatch({ type: 'compare', patch: { showArrow: e.target.checked } })}
                    />
                    화살표 표시
                  </label>
                </div>
                <label>
                  기본 라벨 언어
                  <select value={compare.language} onChange={e => dispatch({ type: 'compare', patch: { language: e.target.value === 'en' ? 'en' : 'ko' } })}>
                    <option value="ko">한국어</option>
                    <option value="en">English</option>
                  </select>
                </label>
                <div className="two-fields">
                  <label>
                    개선 전 라벨
                    <input
                      value={compare.beforeLabel}
                      maxLength={24}
                      onChange={(e) => dispatch({ type: 'compare', patch: { beforeLabel: e.target.value } })}
                    />
                  </label>
                  <label>
                    개선 후 라벨
                    <input
                      value={compare.afterLabel}
                      maxLength={24}
                      onChange={(e) => dispatch({ type: 'compare', patch: { afterLabel: e.target.value } })}
                    />
                  </label>
                </div>
              </div>
            )}

            <label>
              제목
              <textarea
                rows={2}
                value={headlineValue}
                maxLength={100}
                onChange={(event) =>
                  isSlides
                    ? dispatch({ type: 'updateActiveSlide', patch: { headline: event.target.value } })
                    : dispatch({ type: 'copy', patch: { headline: event.target.value } })
                }
              />
            </label>
            <label>
              서브문구
              <input
                value={sublineValue}
                maxLength={120}
                onChange={(event) =>
                  isSlides
                    ? dispatch({ type: 'updateActiveSlide', patch: { subline: event.target.value } })
                    : dispatch({ type: 'copy', patch: { subline: event.target.value } })
                }
              />
            </label>
            <label>
              배지 문구
              <input
                value={badgeValue}
                maxLength={40}
                onChange={(event) =>
                  isSlides
                    ? dispatch({ type: 'updateActiveSlide', patch: { badge: event.target.value } })
                    : dispatch({ type: 'copy', patch: { badge: event.target.value } })
                }
              />
            </label>
            <label>
              배지 모양
              <select value={copy.badgeStyle} onChange={(event) => dispatch({ type: 'copy', patch: { badgeStyle: event.target.value as BadgeStyle } })}>
                {badges.map(([kind, label]) => <option key={kind} value={kind}>{label}</option>)}
              </select>
            </label>
            <div className="two-fields">
              <label>
                위치
                <select value={copy.position} onChange={(event) => dispatch({ type: 'copy', patch: { position: event.target.value as typeof copy.position } })}>
                  <option value="top">상단</option>
                  <option value="bottom">하단</option>
                </select>
              </label>
              <label>
                정렬
                <select value={copy.align} onChange={(event) => dispatch({ type: 'copy', patch: { align: event.target.value as typeof copy.align } })}>
                  <option value="center">가운데</option>
                  <option value="left">왼쪽</option>
                </select>
              </label>
            </div>
            <div className="color-row">
              <label>글자 색 <input type="color" value={copy.color} onChange={(event) => dispatch({ type: 'copy', patch: { color: event.target.value } })} /></label>
              <label>배지 색 <input type="color" value={copy.accent} onChange={(event) => dispatch({ type: 'copy', patch: { accent: event.target.value } })} /></label>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
