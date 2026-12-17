export type UserRole = 'reader' | 'writer';

export type WorkFormat = 'manga' | 'novel' | 'idea';

export type ReadingViewMode = 'ltr' | 'rtl' | 'landscape' | 'ttb';

export type Genre =
  | 'Action'
  | 'Fantasy'
  | 'Romance'
  | 'Sci-Fi'
  | 'Mystery'
  | 'Horror'
  | 'Slice of Life'
  | 'Thriller';

export type SortOption = 'popularity' | 'rating' | 'newest';

export type AppTab = 'explore' | 'downloads' | 'leaderboard' | 'studio';

export type EditorTab = 'publish' | 'stats' | 'creations';

export interface Chapter {
  id: string;
  number: number;
  title: string;
  /** Data-URL or SVG artwork URLs for manga chapters */
  pages?: string[];
  /** Text content for novel / story idea chapters */
  content?: string;
  createdAt: string;
}

export interface Work {
  id: string;
  title: string;
  author: string;
  authorCountry: string;
  format: WorkFormat;
  genre: Genre;
  synopsis: string;
  coverUrl: string;
  views: number;
  downloads: number;
  ratingSum: number;
  ratingCount: number;
  createdAt: string;
  chapters: Chapter[];
  recommendedViewMode?: ReadingViewMode;
  isUserCreated?: boolean;
}

export interface AdUnlockRecord {
  /** Keyed by `${workId}:${chapterId}` */
  viewedChapters: Record<string, boolean>;
  /** Keyed by `${workId}:${chapterId}` */
  downloadedChapters: Record<string, boolean>;
}

export interface PurchaseRecord {
  id: string;
  title: string;
  detail: string;
  amountLabel: string;
  status: 'Completed' | 'Cancelled' | 'Ad-Unlocked';
  createdAt: string;
}

export interface WorkComment {
  id: string;
  authorLabel: string;
  text: string;
  createdAt: string;
}

export interface InklineState {
  role: UserRole | null;
  theme: 'light' | 'dark';
  isPlusSubscriber: boolean;
  plusExpiresAt: string | null;
  adsWatchedCount: number;
  userRatings: Record<string, number>;
  unlocks: AdUnlockRecord;
  works: Work[];
  commentsByWork: Record<string, WorkComment[]>;
  profileUsername: string | null;
  usernamesByUid: Record<string, string>;
  writerName: string;
  writerCountry: string;
  purchaseHistory: PurchaseRecord[];
}

export interface AdGateRequest {
  workId: string;
  chapterId: string;
  action: 'view' | 'download';
  workTitle: string;
  chapterTitle: string;
}
