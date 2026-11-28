import { useEffect, useRef, useState } from 'react';
import { submitPrivateFeedback, type FeedbackPayload } from '../../lib/analytics';

const CATEGORIES: FeedbackPayload['category'][] = [
  '규격 · 여백 불편',
  '원하는 기능 제안',
  '버그 제보',
  '기타',
];

export function FeedbackDrawer({
  open,
  onClose,
  context,
  onSubmitted,
}: {
  open: boolean;
  onClose: () => void;
  context: FeedbackPayload['context'];
  onSubmitted: () => void;
}) {
  const [category, setCategory] = useState<FeedbackPayload['category']>('규격 · 여백 불편');
  const [rating, setRating] = useState(4);
  const [message, setMessage] = useState('');
  const [contact, setContact] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  const panel = useRef<HTMLDivElement>(null);
  const latestClose = useRef(onClose);
  latestClose.current = onClose;
  useEffect(() => {
    if (!open || !panel.current) return;
    const previous = document.activeElement;
    const root = panel.current;
    root.focus();
    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        latestClose.current();
      }
      if (event.key !== 'Tab') return;
      const focusable = [...root.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), textarea:not(:disabled), select:not(:disabled), a[href]')];
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;
      if (first && last && (active === root || !root.contains(active) || (event.shiftKey ? active === first : active === last))) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      }
    }
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('keydown', handleKey);
      if (previous instanceof HTMLElement) previous.focus();
    };
  }, [open]);

  if (!open) return null;

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!message.trim()) {
      setError('불편했던 점이나 바라는 기능을 한 줄만 적어주세요.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const result = await submitPrivateFeedback({
        category,
        rating,
        message: message.trim(),
        contact: contact.trim() || undefined,
        context,
      });
      if (!result.ok) {
        setError(result.savedLocally ? '제작자에게 전달되지 않았어요. 이 브라우저에 의견을 보관했어요.' : '의견을 전송하거나 보관하지 못했어요.');
        return;
      }
      setDone(true);
      setMessage('');
      setContact('');
      onSubmitted();
    } catch {
      setError('전송 중 문제가 생겼어요. 잠시 후 다시 시도해 주세요.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="feedback-title" className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div>
            <h2 id="feedback-title">비공개 문의함 · 피드백</h2>
            <p>보내기를 누르면 의견과 선택한 연락처가 설정된 피드백 수신처로 전송됩니다.</p>
          </div>
          <button type="button" className="icon-close" aria-label="닫기" onClick={onClose}>×</button>
        </div>

        {done ? (
          <div className="feedback-done" role="status">
            <strong>피드백이 비공개로 접수되었습니다.</strong>
            <p>남겨주신 의견을 바탕으로 다음 업데이트에 바로 반영할게요.</p>
            <button
              type="button"
              className="export-button"
              onClick={() => {
                setDone(false);
                onClose();
              }}
            >
              스튜디오로 돌아가기
            </button>
          </div>
        ) : (
          <form className="feedback-form" onSubmit={handleSubmit}>
            <div className="feedback-chips" role="group" aria-label="문의 유형">
              {CATEGORIES.map((item) => (
                <button
                  key={item}
                  type="button"
                  aria-pressed={category === item}
                  onClick={() => setCategory(item)}
                >
                  {item}
                </button>
              ))}
            </div>

            <div className="rating-row">
              <span>현재 사용 만족도</span>
              <div className="rating-buttons" role="group" aria-label="만족도 선택">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    aria-pressed={rating === n}
                    onClick={() => setRating(n)}
                  >
                    {n}점
                  </button>
                ))}
              </div>
            </div>

            <label>
              어떤 점이 불편했거나 필요하신가요?
              <textarea
                rows={4}
                maxLength={1200}
                placeholder="예: 스마트스토어 세로 이미지에 4장까지 넣고 싶어요 / 특정 기종 프레임이 있으면 좋겠어요"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
              />
            </label>

            <label>
              답변 받을 이메일 또는 연락처 (선택)
              <input
                type="text"
                maxLength={120}
                placeholder="답변이 필요할 때만 남겨주세요"
                value={contact}
                onChange={(e) => setContact(e.target.value)}
              />
            </label>

            {error && <p className="feedback-error" role="alert">{error}</p>}

            <div className="modal-actions">
              <button type="button" className="secondary-button" onClick={onClose}>취소</button>
              <button type="submit" className="export-button" disabled={busy}>
                {busy ? '전달 중…' : '비공개로 보내기'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
