import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { getCurrentFirebaseIdToken } from './firebase';
import {
  Chapter,
  PurchaseRecord,
  ReadingViewMode,
  UserRole,
  Work,
  WorkComment,
  WorkFormat,
  Genre,
} from '../types';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL?.trim() ?? '';
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() ?? '';

export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      accessToken: async () => (await getCurrentFirebaseIdToken()) ?? '',
    })
  : null;

interface DbWorkRow {
  id: string;
  author_uid: string | null;
  title: string;
  author_name: string;
  author_country: string;
  format: WorkFormat;
  genre: Genre;
  synopsis: string;
  cover_url: string;
  recommended_view_mode: ReadingViewMode;
  views: number;
  downloads: number;
  rating_sum: number;
  rating_count: number;
  created_at: string;
  chapters: Array<{
    id: string;
    chapter_number: number;
    title: string;
    pages: string[] | null;
    content: string | null;
    created_at: string;
  }>;
}

export async function fetchCatalogFromSupabase(currentUid?: string): Promise<{
  works: Work[];
  commentsByWork: Record<string, WorkComment[]>;
  adsWatchedCount: number;
} | null> {
  if (!supabase) return null;

  const { data: workRows, error: workError } = await supabase
    .from('works')
    .select(
      'id, author_uid, title, author_name, author_country, format, genre, synopsis, cover_url, recommended_view_mode, views, downloads, rating_sum, rating_count, created_at, chapters(id, chapter_number, title, pages, content, created_at)'
    )
    .order('created_at', { ascending: false });

  if (workError || !workRows) return null;

  const works: Work[] = (workRows as DbWorkRow[]).map((row) => ({
    id: row.id,
    title: row.title,
    author: row.author_name,
    authorCountry: row.author_country,
    format: row.format,
    genre: row.genre,
    synopsis: row.synopsis,
    coverUrl: row.cover_url,
    recommendedViewMode: row.recommended_view_mode,
    views: Number(row.views || 0),
    downloads: Number(row.downloads || 0),
    ratingSum: Number(row.rating_sum || 0),
    ratingCount: Number(row.rating_count || 0),
    createdAt: row.created_at,
    isUserCreated: Boolean(currentUid && row.author_uid === currentUid),
    chapters: (row.chapters ?? [])
      .sort((a, b) => a.chapter_number - b.chapter_number)
      .map((ch) => ({
        id: ch.id,
        number: ch.chapter_number,
        title: ch.title,
        pages: ch.pages ?? undefined,
        content: ch.content ?? undefined,
        createdAt: ch.created_at,
      })),
  }));

  const [{ data: commentRows }, { count: adCount }] = await Promise.all([
    supabase
      .from('comments')
      .select('id, work_id, author_label, body, created_at')
      .order('created_at', { ascending: false }),
    supabase.from('ad_events').select('*', { count: 'exact', head: true }),
  ]);

  const commentsByWork: Record<string, WorkComment[]> = {};
  for (const row of commentRows ?? []) {
    const wid = String(row.work_id);
    if (!commentsByWork[wid]) commentsByWork[wid] = [];
    commentsByWork[wid].push({
      id: String(row.id),
      authorLabel: String(row.author_label),
      text: String(row.body),
      createdAt: String(row.created_at),
    });
  }

  return {
    works,
    commentsByWork,
    adsWatchedCount: adCount ?? 0,
  };
}

export async function syncProfileToSupabase(params: {
  uid: string;
  username: string;
  displayName?: string;
  writerName: string;
  country: string;
  role: UserRole;
  isPlusSubscriber: boolean;
  plusExpiresAt: string | null;
}): Promise<void> {
  if (!supabase) return;
  await supabase.from('profiles').upsert(
    {
      uid: params.uid,
      username: params.username,
      display_name: params.displayName ?? params.writerName,
      writer_name: params.writerName,
      country: params.country,
      role: params.role,
      is_plus_subscriber: params.isPlusSubscriber,
      plus_expires_at: params.plusExpiresAt,
    },
    { onConflict: 'uid' }
  );
}

export async function publishWorkToSupabase(work: Work, authorUid: string): Promise<void> {
  if (!supabase) return;

  const { error: workErr } = await supabase.from('works').insert({
    id: work.id,
    author_uid: authorUid,
    title: work.title,
    author_name: work.author,
    author_country: work.authorCountry,
    format: work.format,
    genre: work.genre,
    synopsis: work.synopsis,
    cover_url: work.coverUrl,
    recommended_view_mode: work.recommendedViewMode ?? 'ttb',
    views: work.views,
    downloads: work.downloads,
    rating_sum: work.ratingSum,
    rating_count: work.ratingCount,
    created_at: work.createdAt,
  });

  if (workErr) throw workErr;

  if (work.chapters.length > 0) {
    const ch = work.chapters[0];
    await supabase.from('chapters').insert({
      id: ch.id,
      work_id: work.id,
      chapter_number: ch.number,
      title: ch.title,
      pages: ch.pages ?? null,
      content: ch.content ?? null,
      created_at: ch.createdAt,
    });

    await supabase.from('terms_acceptances').insert({
      user_uid: authorUid,
      work_id: work.id,
      chapter_id: ch.id,
    });
  }
}

export async function addChapterToSupabase(
  workId: string,
  chapter: Chapter,
  authorUid: string
): Promise<void> {
  if (!supabase) return;

  await supabase.from('chapters').insert({
    id: chapter.id,
    work_id: workId,
    chapter_number: chapter.number,
    title: chapter.title,
    pages: chapter.pages ?? null,
    content: chapter.content ?? null,
    created_at: chapter.createdAt,
  });

  await supabase.from('terms_acceptances').insert({
    user_uid: authorUid,
    work_id: workId,
    chapter_id: chapter.id,
  });
}

export async function deleteWorkFromSupabase(workId: string): Promise<void> {
  if (!supabase) return;
  await supabase.from('works').delete().eq('id', workId);
}

export async function deleteChapterFromSupabase(chapterId: string): Promise<void> {
  if (!supabase) return;
  await supabase.from('chapters').delete().eq('id', chapterId);
}

export async function recordUnlockToSupabase(params: {
  userUid: string;
  workId: string;
  chapterId: string;
  action: 'view' | 'download';
  viaAd: boolean;
  revenueInr: number;
}): Promise<void> {
  if (!supabase) return;

  await supabase.from('chapter_unlocks').upsert(
    {
      user_uid: params.userUid,
      work_id: params.workId,
      chapter_id: params.chapterId,
      unlock_type: params.action,
      unlocked_via: params.viaAd ? 'ad' : 'plus',
    },
    { onConflict: 'user_uid,work_id,chapter_id,unlock_type', ignoreDuplicates: true }
  );

  if (params.viaAd) {
    await supabase.from('ad_events').insert({
      user_uid: params.userUid,
      work_id: params.workId,
      chapter_id: params.chapterId,
      action: params.action,
      revenue_inr: params.revenueInr,
    });
  }
}

export async function upsertRatingToSupabase(
  workId: string,
  userUid: string,
  stars: number
): Promise<void> {
  if (!supabase) return;
  await supabase.from('ratings').upsert(
    { work_id: workId, user_uid: userUid, stars },
    { onConflict: 'work_id,user_uid' }
  );
}

export async function addCommentToSupabase(params: {
  id: string;
  workId: string;
  userUid: string;
  authorLabel: string;
  text: string;
  createdAt: string;
}): Promise<void> {
  if (!supabase) return;
  await supabase.from('comments').insert({
    id: params.id,
    work_id: params.workId,
    user_uid: params.userUid,
    author_label: params.authorLabel,
    body: params.text,
    created_at: params.createdAt,
  });
}

export async function recordPurchaseToSupabase(
  userUid: string,
  purchase: PurchaseRecord
): Promise<void> {
  if (!supabase) return;
  await supabase.from('purchases').insert({
    id: purchase.id,
    user_uid: userUid,
    title: purchase.title,
    detail: purchase.detail,
    amount_label: purchase.amountLabel,
    status: purchase.status,
    created_at: purchase.createdAt,
  });
}
