import { InklineState, ReadingViewMode, Work } from '../types';

export const VIEW_MODE_OPTIONS: Array<{
  value: ReadingViewMode;
  label: string;
  shortLabel: string;
}> = [
  { value: 'ltr', label: 'Left to Right', shortLabel: 'Left → Right' },
  { value: 'rtl', label: 'Right to Left', shortLabel: 'Right ← Left' },
  { value: 'landscape', label: 'Landscape', shortLabel: 'Landscape' },
  { value: 'ttb', label: 'Top to Bottom (Scroll)', shortLabel: 'Top → Bottom' },
];

export function getViewModeLabel(mode?: ReadingViewMode): string {
  return VIEW_MODE_OPTIONS.find((m) => m.value === mode)?.label ?? 'Top to Bottom (Scroll)';
}

const STORAGE_KEY = 'inkline_state_v3';

export const DEFAULT_AD_VALUE_INR = 12.5; // Internal ad_events accounting value (not shown publicly)

export function getInitialState(): InklineState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<InklineState>;
      if (parsed && Array.isArray(parsed.works)) {
        return {
          role: parsed.role ?? null,
          theme: parsed.theme === 'dark' ? 'dark' : 'light',
          isPlusSubscriber: Boolean(parsed.isPlusSubscriber),
          plusExpiresAt: parsed.plusExpiresAt ?? null,
          adsWatchedCount: typeof parsed.adsWatchedCount === 'number' ? parsed.adsWatchedCount : 0,
          userRatings: parsed.userRatings ?? {},
          unlocks: parsed.unlocks ?? { viewedChapters: {}, downloadedChapters: {} },
          works: parsed.works,
          commentsByWork: parsed.commentsByWork ?? {},
          profileUsername:
            parsed.profileUsername && parsed.profileUsername !== 'inkline_reader'
              ? parsed.profileUsername
              : null,
          usernamesByUid: parsed.usernamesByUid ?? {},
          writerName: parsed.writerName ?? 'Nova Ink',
          writerCountry: parsed.writerCountry ?? 'India',
          purchaseHistory: Array.isArray(parsed.purchaseHistory) ? parsed.purchaseHistory : [],
        };
      }
    }
  } catch {
    // Fallback to empty dynamic state if storage is corrupt or unavailable
  }

  return {
    role: null,
    theme: 'light',
    isPlusSubscriber: false,
    plusExpiresAt: null,
    adsWatchedCount: 0,
    userRatings: {},
    unlocks: {
      viewedChapters: {},
      downloadedChapters: {},
    },
    works: [],
    commentsByWork: {},
    profileUsername: null,
    usernamesByUid: {},
    writerName: 'Nova Ink',
    writerCountry: 'India',
    purchaseHistory: [],
  };
}

export function saveState(state: InklineState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors in private browsing
  }
}

export function resetState(): InklineState {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
  return getInitialState();
}

export function getAverageRating(work: Work): number {
  if (work.ratingCount === 0) return 0;
  return work.ratingSum / work.ratingCount;
}

/**
 * Bayesian weighted score prevents 1-vote 5.0 series from beating battle-tested series
 * with many ratings on the month-end Top Rated leaderboard.
 */
export function getWeightedRating(work: Work, minVotes = 50, priorMean = 4.4): number {
  const v = work.ratingCount;
  if (v === 0) return 0;
  const r = work.ratingSum / v;
  return (v / (v + minVotes)) * r + (minVotes / (v + minVotes)) * priorMean;
}

export function chapterKey(workId: string, chapterId: string): string {
  return `${workId}:${chapterId}`;
}

export function formatNumber(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

export function normalizeUsername(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '')
    .slice(0, 20);
}

export function validateUsername(raw: string): string | null {
  const clean = normalizeUsername(raw);
  if (clean.length < 3) {
    return 'Username must be at least 3 characters (letters, numbers, or _).';
  }
  if (!/^[a-z0-9_]{3,20}$/.test(clean)) {
    return 'Username can only use lowercase letters, numbers, and underscores.';
  }
  return null;
}
