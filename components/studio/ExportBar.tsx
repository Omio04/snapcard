import type { StudioMode } from '../../lib/state';

export function ExportBar({
  mode,
  slideCount,
  ready,
  singleReady,
  onCopy,
  saving,
  exportCount,
  onSavePng,
  onSaveZip,
  onOpenFeedback,
}: {
  mode: StudioMode;
  slideCount: number;
  ready: boolean;
  singleReady: boolean;
  onCopy: () => void;
  saving: boolean;
  exportCount: number;
  onSavePng: () => void;
  onSaveZip: () => void;
  onOpenFeedback?: () => void;
}) {
  return (
    <div className="topbar-actions">
      <span className="export-counter" title="이 브라우저에서 내보내기를 시작한 횟수">
        저장 {exportCount.toLocaleString()}회
      </span>
      {onOpenFeedback && <button type="button" className="secondary-button feedback-trigger" onClick={onOpenFeedback}>
        비공개 피드백
      </button>}
      <button className="secondary-button" type="button" disabled={!singleReady || saving} onClick={onCopy}>이미지 복사</button>
      {mode === 'slides' ? (
        <>
          <button className="secondary-button" type="button" disabled={!singleReady || saving} onClick={onSavePng}>
            현재 PNG
          </button>
          <button className="export-button" type="button" disabled={!ready || saving} onClick={onSaveZip}>
            {saving ? 'ZIP 생성 중…' : `전체 ZIP 저장 (${slideCount}장)`}
          </button>
        </>
      ) : (
        <button className="export-button" type="button" disabled={!singleReady || saving} onClick={onSavePng}>
          {saving ? 'PNG 생성 중…' : 'PNG 저장'}
        </button>
      )}
    </div>
  );
}
