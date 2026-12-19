import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { getCurrentFirebaseIdToken } from './firebase';
import {
  Chapter,
  Genre,
  ModerationStatus,
  PageFingerprint,
  PurchaseRecord,
  ReadingViewMode,
  StaffRole,
  UserRole,
  Work,
  WorkComment,
  WorkFormat,
} from '../types';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL?.trim() ?? '';
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() ?? '';

export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      accessToken: () => getCurrentFirebaseIdToken(),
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
  moderation_status?: ModerationStatus;
  ownership_proof?: string | null;
  duplicate_warning?: string | null;
  claimed_by?: string | null;
  reviewed_by?: string | null;
  reviewed_at?: string | null;
  rejection_reason?: string | null;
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
    moderation_status?: ModerationStatus;
    rejection_reason?: string | null;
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
      'id, author_uid, title, author_name, author_country, format, genre, synopsis, cover_url, recommended_view_mode, moderation_status, ownership_proof, duplicate_warning, claimed_by, reviewed_by, reviewed_at, rejection_reason, views, downloads, rating_sum, rating_count, created_at, chapters(id, chapter_number, title, pages, content, moderation_status, rejection_reason, created_at)'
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
    moderationStatus: row.moderation_status ?? 'approved',
    ownershipProof: row.ownership_proof ?? undefined,
    duplicateWarning: row.duplicate_warning ?? undefined,
    claimedBy: row.claimed_by ?? null,
    reviewedBy: row.reviewed_by ?? null,
    reviewedAt: row.reviewed_at ?? null,
    rejectionReason: row.rejection_reason ?? null,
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
        moderationStatus: ch.moderation_status ?? 'approved',
        rejectionReason: ch.rejection_reason ?? null,
        createdAt: ch.created_at,
      })),
  }));

  const [{ data: commentRows }, { data: adStatsRow }] = await Promise.all([
    supabase
      .from('comments')
      .select('id, work_id, author_label, body, created_at')
      .order('created_at', { ascending: false }),
    supabase.from('ad_stats').select('total_ads_watched').eq('id', 1).maybeSingle(),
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
    adsWatchedCount: Number(adStatsRow?.total_ads_watched ?? 0),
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
  const { error } = await supabase.from('profiles').upsert(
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
  if (error) {
    if (error.code === '23505') {
      throw new Error('That @username is already taken. Please pick another one.');
    }
    throw new Error(error.message || 'Unable to save profile username.');
  }
}

export async function fetchStaffRoleFromSupabase(uid: string): Promise<StaffRole> {
  if (!supabase) return 'user';
  const { data, error } = await supabase
    .from('profiles')
    .select('staff_role')
    .eq('uid', uid)
    .maybeSingle();
  if (error || !data?.staff_role) return 'user';
  const role = String(data.staff_role);
  return role === 'moderator' || role === 'admin' ? role : 'user';
}

export async function checkDuplicateFingerprintsInSupabase(
  fingerprints: PageFingerprint[],
  excludeWorkId?: string
): Promise<string | undefined> {
  if (!supabase || fingerprints.length === 0) return undefined;
  const sha256s = fingerprints.map((f) => f.sha256).filter(Boolean);
  const dhashes = fingerprints.map((f) => f.dhash).filter((v): v is string => Boolean(v));
  const { data, error } = await supabase.rpc('find_duplicate_fingerprints', {
    p_sha256s: sha256s,
    p_dhashes: dhashes,
    p_exclude_work_id: excludeWorkId ?? null,
  });
  if (error || !Array.isArray(data) || data.length === 0) return undefined;
  const match = data[0] as { matched_title?: string; match_type?: string };
  return `Possible copyright/duplicate match with "${match.matched_title ?? 'Existing Work'}" (${
    match.match_type === 'exact_sha256' ? 'exact file match' : 'visual similarity'
  })`;
}

async function saveFingerprintsToSupabase(
  workId: string,
  chapterId: string | null,
  fingerprints?: PageFingerprint[]
): Promise<void> {
  if (!supabase || !fingerprints || fingerprints.length === 0) return;
  await supabase.from('page_fingerprints').insert(
    fingerprints.map((fp) => ({
      work_id: workId,
      chapter_id: chapterId,
      sha256: fp.sha256,
      dhash: fp.dhash ?? null,
    }))
  );
}

export async function publishWorkToSupabase(work: Work, authorUid: string): Promise<void> {
  if (!supabase) return;

  const allFingerprints = [
    ...(work.pageFingerprints ?? []),
    ...(work.chapters[0]?.pageFingerprints ?? []),
  ];
  const duplicateWarning =
    work.duplicateWarning ?? (await checkDuplicateFingerprintsInSupabase(allFingerprints, work.id));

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
    moderation_status: 'pending_review',
    ownership_proof: work.ownershipProof ?? null,
    duplicate_warning: duplicateWarning ?? null,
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
      moderation_status: 'pending_review',
      created_at: ch.createdAt,
    });

    await supabase.from('terms_acceptances').insert({
      user_uid: authorUid,
      work_id: work.id,
      chapter_id: ch.id,
      terms_version: '2026-12-19',
    });

    await saveFingerprintsToSupabase(work.id, ch.id, allFingerprints);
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
    moderation_status: 'pending_review',
    created_at: chapter.createdAt,
  });

  await supabase.from('terms_acceptances').insert({
    user_uid: authorUid,
    work_id: workId,
    chapter_id: chapter.id,
    terms_version: '2026-12-19',
  });

  await saveFingerprintsToSupabase(workId, chapter.id, chapter.pageFingerprints);
}

export async function reviewWorkInSupabase(params: {
  workId: string;
  action: 'claim' | 'release' | 'approved' | 'rejected' | 'changes_requested';
  reason?: string;
  copyrightChecked?: boolean;
  ownershipChecked?: boolean;
  nsfwChecked?: boolean;
}): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.rpc('review_work_submission', {
    p_work_id: params.workId,
    p_action: params.action,
    p_reason: params.reason ?? null,
    p_copyright_checked: Boolean(params.copyrightChecked),
    p_ownership_checked: Boolean(params.ownershipChecked),
    p_nsfw_checked: Boolean(params.nsfwChecked),
  });
  if (error) throw error;
}

export function subscribeToCatalogRealtime(onChange: () => void): () => void {
  if (!supabase) return () => undefined;
  const channel = supabase
    .channel('inkline-catalog-realtime')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'works' }, onChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'chapters' }, onChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'comments' }, onChange)
    .subscribe();

  return () => {
    supabase?.removeChannel(channel);
  };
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
