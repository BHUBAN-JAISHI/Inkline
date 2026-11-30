import { InklineState, ReadingViewMode, Work, WorkComment } from '../types';
import { SEED_WORKS } from '../data/seedWorks';

export const SEED_COMMENTS: Record<string, WorkComment[]> = {
  'w-kurogane-ash': [
    {
      id: 'cm-1',
      authorLabel: '@akira_reads',
      text: 'The panel framing in Sector 09 hits hard—worth unlocking Chapter 1 right away!',
      createdAt: '2026-11-28T14:20:00Z',
    },
    {
      id: 'cm-2',
      authorLabel: '@mira_ink',
      text: 'Right-to-left view feels super crisp on this series.',
      createdAt: '2026-11-29T09:10:00Z',
    },
  ],
  'w-crescent-ledger': [
    {
      id: 'cm-3',
      authorLabel: '@dev_varanasi',
      text: 'Love the clocktower mystery hook. Chapter 2 cliffhanger got me!',
      createdAt: '2026-11-27T18:45:00Z',
    },
  ],
  'w-glass-orbit': [
    {
      id: 'cm-4',
      authorLabel: '@solaris99',
      text: 'That 6-minute early signal twist gave me chills.',
      createdAt: '2026-11-28T20:15:00Z',
    },
  ],
};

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

const STORAGE_KEY = 'inkline_mvp_state_v2';

export const DEFAULT_AD_VALUE_INR = 12.5; // Simulated rewarded-ad revenue added per view/download

export function getInitialState(): InklineState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<InklineState>;
      if (parsed && Array.isArray(parsed.works) && parsed.works.length > 0) {
        return {
          role: parsed.role ?? null,
          theme: parsed.theme === 'dark' ? 'dark' : 'light',
          isPlusSubscriber: Boolean(parsed.isPlusSubscriber),
          plusExpiresAt: parsed.plusExpiresAt ?? null,
          adPoolInr: typeof parsed.adPoolInr === 'number' ? parsed.adPoolInr : 48250,
          adsWatchedCount: typeof parsed.adsWatchedCount === 'number' ? parsed.adsWatchedCount : 3860,
          userRatings: parsed.userRatings ?? {},
          unlocks: parsed.unlocks ?? { viewedChapters: {}, downloadedChapters: {} },
          works: parsed.works,
          commentsByWork: parsed.commentsByWork ?? SEED_COMMENTS,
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
    // Fallback to seed state if storage is corrupt or unavailable
  }

  return {
    role: null,
    theme: 'light',
    isPlusSubscriber: false,
    plusExpiresAt: null,
    adPoolInr: 48250,
    adsWatchedCount: 3860,
    userRatings: {},
    unlocks: {
      viewedChapters: {},
      downloadedChapters: {},
    },
    works: SEED_WORKS,
    commentsByWork: SEED_COMMENTS,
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
 * with hundreds of ratings on the month-end Top Rated prize leaderboard.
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

export function formatInr(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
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
