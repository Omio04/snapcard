export function ExportBar({ ready, saving, onSave }: {
  ready: boolean;
  saving: boolean;
  onSave: () => void;
}) {
  return (
    <button className="export-button" type="button" disabled={!ready || saving} onClick={onSave}>
      {saving ? 'PNG 생성 중…' : 'PNG 저장'}
    </button>
  );
}
