export type TelemetryEventName =
  | 'png_export'
  | 'zip_export'
  | 'mode_change'
  | 'preset_change'
  | 'feedback_submit'
  | 'sample_export'
  | 'user_export';

export type LocalStats = {
  totalExports: number;
  pngExports: number;
  zipExports: number;
  feedbackCount: number;
  lastExportAt?: string;
  sampleExports?: number;
  userExports?: number;
};

export type FeedbackPayload = {
  category: '규격 · 여백 불편' | '원하는 기능 제안' | '버그 제보' | '기타';
  rating: number;
  message: string;
  contact?: string;
  context: {
    presetId: string;
    mode: string;
    detailLayout: string;
    totalExports: number;
  };
};

const STATS_KEY = 'snapcard_anon_stats_v1';
const FEEDBACK_KEY = 'snapcard_private_feedback_log_v1';

// Optional external endpoints for static hosting (GitHub Pages / Vercel / Cloudflare Pages).
// Set NEXT_PUBLIC_ANALYTICS_ENDPOINT / NEXT_PUBLIC_FEEDBACK_ENDPOINT in .env.local (e.g. Formspree, Cloudflare Worker, or Webhook).
const ANALYTICS_ENDPOINT = process.env.NEXT_PUBLIC_ANALYTICS_ENDPOINT || '';
const FEEDBACK_ENDPOINT = process.env.NEXT_PUBLIC_FEEDBACK_ENDPOINT || '';
export const canReceiveFeedback = Boolean(FEEDBACK_ENDPOINT);

const defaultStats: LocalStats = {
  totalExports: 0,
  pngExports: 0,
  zipExports: 0,
  feedbackCount: 0,
};

export function readLocalStats(): LocalStats {
  if (typeof window === 'undefined') return defaultStats;
  try {
    const raw = window.localStorage.getItem(STATS_KEY);
    if (!raw) return defaultStats;
    const parsed = JSON.parse(raw) as Partial<LocalStats>;
    return {
      totalExports: Number(parsed.totalExports) || 0,
      pngExports: Number(parsed.pngExports) || 0,
      zipExports: Number(parsed.zipExports) || 0,
      feedbackCount: Number(parsed.feedbackCount) || 0,
      lastExportAt: parsed.lastExportAt,
      sampleExports: Number(parsed.sampleExports) || 0,
      userExports: Number(parsed.userExports) || 0,
    };
  } catch {
    return defaultStats;
  }
}

function writeLocalStats(next: LocalStats) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STATS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

export async function fetchServerStats(): Promise<LocalStats | null> {
  if (!ANALYTICS_ENDPOINT) return null;
  try {
    const res = await fetch(ANALYTICS_ENDPOINT, { method: 'GET', cache: 'no-store' });
    if (!res.ok) return null;
    const data = (await res.json()) as Partial<LocalStats>;
    return {
      totalExports: Number(data.totalExports) || 0,
      pngExports: Number(data.pngExports) || 0,
      zipExports: Number(data.zipExports) || 0,
      feedbackCount: Number(data.feedbackCount) || 0,
    };
  } catch {
    return null;
  }
}

export async function trackEvent(
  event: TelemetryEventName,
  meta?: Record<string, string | number | boolean>,
): Promise<LocalStats> {
  const current = readLocalStats();
  const next: LocalStats = { ...current };
  if (event === 'sample_export' || event === 'user_export') {
    const key = event === 'sample_export' ? 'sampleExports' : 'userExports';
    next[key] = (next[key] ?? 0) + 1;
    next.totalExports += 1;
    if (meta?.format === 'png') next.pngExports += 1;
    if (meta?.format === 'zip') next.zipExports += 1;
    next.lastExportAt = new Date().toISOString();
  } else if (event === 'png_export') {
    next.totalExports += 1;
    next.pngExports += 1;
    next.lastExportAt = new Date().toISOString();
  } else if (event === 'zip_export') {
    next.totalExports += 1;
    next.zipExports += 1;
    next.lastExportAt = new Date().toISOString();
  } else if (event === 'feedback_submit') {
    next.feedbackCount += 1;
  }
  writeLocalStats(next);

  if (ANALYTICS_ENDPOINT) {
    const payload = JSON.stringify({
      event,
      meta: meta ?? {},
      ts: new Date().toISOString(),
    });
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
        const blob = new Blob([payload], { type: 'application/json' });
        navigator.sendBeacon(ANALYTICS_ENDPOINT, blob);
      } else {
        void fetch(ANALYTICS_ENDPOINT, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: payload,
          keepalive: true,
        });
      }
    } catch {
      // Silent fallback
    }
  }

  return next;
}

export async function submitPrivateFeedback(
  payload: FeedbackPayload,
): Promise<{ ok: boolean; savedLocally: boolean }> {
  let savedLocally = false;
  try {
    const raw = window.localStorage.getItem(FEEDBACK_KEY);
    const list = raw ? (JSON.parse(raw) as unknown[]) : [];
    const { contact: _contact, ...local } = payload;
    list.push({ ...local, ts: new Date().toISOString() });
    window.localStorage.setItem(FEEDBACK_KEY, JSON.stringify(list.slice(-30)));
    savedLocally = true;
  } catch {
    // Ignore storage error
  }

  if (!FEEDBACK_ENDPOINT) {
    return { ok: false, savedLocally };
  }

  try {
    const res = await fetch(FEEDBACK_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      await trackEvent('feedback_submit', { category: payload.category, rating: payload.rating,
        presetId: payload.context.presetId, mode: payload.context.mode });
    }
    return { ok: res.ok, savedLocally };
  } catch {
    return { ok: false, savedLocally };
  }
}
