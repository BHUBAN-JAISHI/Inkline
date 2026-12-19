-- ============================================================================
-- Inkline PostgreSQL Schema for Supabase
-- Hardened with RLS, Moderation Team Gate (2-5 Reviewers), Realtime & Security
-- ============================================================================

-- 1. User Profiles (keyed by Firebase UID; username & staff_role protected)
create table if not exists public.profiles (
  uid text primary key,
  username text unique not null check (username ~ '^[a-z0-9_]{3,20}$'),
  display_name text,
  writer_name text not null default 'Nova Ink',
  country text not null default 'Global',
  role text not null default 'reader' check (role in ('reader', 'writer')),
  staff_role text not null default 'user' check (staff_role in ('user', 'moderator', 'admin')),
  is_plus_subscriber boolean not null default false,
  plus_expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles
  add column if not exists staff_role text not null default 'user';

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'profiles_staff_role_check'
      and conrelid = 'public.profiles'::regclass
  ) then
    alter table public.profiles
      add constraint profiles_staff_role_check check (staff_role in ('user', 'moderator', 'admin'));
  end if;
end $$;

-- Prevent changing username after creation & prevent client-side staff_role self-escalation
create or replace function public.guard_profile_immutable_fields()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    if (select auth.jwt()) is not null and new.staff_role <> 'user' then
      raise exception 'Staff roles can only be assigned by platform administrators.';
    end if;
  elsif tg_op = 'UPDATE' then
    if old.username is not null and new.username <> old.username then
      raise exception 'Profile username is permanent and cannot be changed.';
    end if;
    if (select auth.jwt()) is not null and new.staff_role is distinct from old.staff_role then
      raise exception 'Staff roles can only be modified by platform administrators.';
    end if;
  end if;
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_prevent_username_change on public.profiles;
drop trigger if exists trg_guard_profile_immutable_fields on public.profiles;
create trigger trg_guard_profile_immutable_fields
  before insert or update on public.profiles
  for each row execute function public.guard_profile_immutable_fields();

-- Helper function: checks whether caller belongs to the 2-5 member moderation team
create or replace function public.is_moderator()
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles p
    where p.uid = ((select auth.jwt()) ->> 'sub')
      and p.staff_role in ('moderator', 'admin')
  );
$$;

revoke all on function public.is_moderator() from public, anon;
grant execute on function public.is_moderator() to authenticated;

-- 2. Published Works (Manga, Novels, Story Ideas — gated by team moderation before public view)
create table if not exists public.works (
  id text primary key,
  author_uid text references public.profiles(uid) on delete set null,
  title text not null,
  author_name text not null,
  author_country text not null default 'Global',
  format text not null check (format in ('manga', 'novel', 'idea')),
  genre text not null,
  synopsis text not null,
  cover_url text not null,
  recommended_view_mode text not null default 'ttb' check (recommended_view_mode in ('ltr', 'rtl', 'landscape', 'ttb')),
  moderation_status text not null default 'pending_review' check (moderation_status in ('pending_review', 'approved', 'rejected', 'changes_requested')),
  ownership_proof text,
  duplicate_warning text,
  claimed_by text references public.profiles(uid) on delete set null,
  claimed_at timestamptz,
  reviewed_by text references public.profiles(uid) on delete set null,
  reviewed_at timestamptz,
  rejection_reason text,
  views bigint not null default 0,
  downloads bigint not null default 0,
  rating_sum bigint not null default 0,
  rating_count bigint not null default 0,
  created_at timestamptz not null default now()
);

alter table public.works
  add column if not exists moderation_status text not null default 'pending_review',
  add column if not exists ownership_proof text,
  add column if not exists duplicate_warning text,
  add column if not exists claimed_by text references public.profiles(uid) on delete set null,
  add column if not exists claimed_at timestamptz,
  add column if not exists reviewed_by text references public.profiles(uid) on delete set null,
  add column if not exists reviewed_at timestamptz,
  add column if not exists rejection_reason text;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'works_moderation_status_check'
      and conrelid = 'public.works'::regclass
  ) then
    alter table public.works
      add constraint works_moderation_status_check
      check (moderation_status in ('pending_review', 'approved', 'rejected', 'changes_requested'));
  end if;
end $$;

create index if not exists idx_works_genre on public.works(genre);
create index if not exists idx_works_format on public.works(format);
create index if not exists idx_works_views on public.works(views desc);
create index if not exists idx_works_author_uid on public.works(author_uid);
create index if not exists idx_works_moderation_status on public.works(moderation_status, created_at desc);
create index if not exists idx_works_claimed_by on public.works(claimed_by) where claimed_by is not null;
create index if not exists idx_works_reviewed_by on public.works(reviewed_by) where reviewed_by is not null;

-- Prevent non-moderators from self-approving works via direct update
create or replace function public.protect_work_moderation_fields()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (select auth.jwt()) is not null and not public.is_moderator() then
    if new.moderation_status = 'approved'
       or (new.moderation_status is distinct from old.moderation_status and new.moderation_status <> 'pending_review')
       or new.reviewed_by is distinct from old.reviewed_by
       or new.reviewed_at is distinct from old.reviewed_at
       or new.claimed_by is distinct from old.claimed_by
       or new.claimed_at is distinct from old.claimed_at then
      raise exception 'Only Inkline moderators can approve or change review status.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_protect_work_moderation_fields on public.works;
create trigger trg_protect_work_moderation_fields
  before update on public.works
  for each row execute function public.protect_work_moderation_fields();

-- Prevent non-moderators from self-approving chapters via direct update
create or replace function public.protect_chapter_moderation_fields()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (select auth.jwt()) is not null and not public.is_moderator() then
    if new.moderation_status = 'approved'
       or (new.moderation_status is distinct from old.moderation_status and new.moderation_status <> 'pending_review')
       or new.reviewed_by is distinct from old.reviewed_by
       or new.reviewed_at is distinct from old.reviewed_at then
      raise exception 'Only Inkline moderators can approve or change chapter review status.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_protect_chapter_moderation_fields on public.chapters;
create trigger trg_protect_chapter_moderation_fields
  before update on public.chapters
  for each row execute function public.protect_chapter_moderation_fields();

-- 3. Chapters (pending team verification before public read)
create table if not exists public.chapters (
  id text primary key,
  work_id text not null references public.works(id) on delete cascade,
  chapter_number integer not null,
  title text not null,
  pages jsonb,
  content text,
  moderation_status text not null default 'pending_review' check (moderation_status in ('pending_review', 'approved', 'rejected', 'changes_requested')),
  reviewed_by text references public.profiles(uid) on delete set null,
  reviewed_at timestamptz,
  rejection_reason text,
  created_at timestamptz not null default now()
);

alter table public.chapters
  add column if not exists moderation_status text not null default 'pending_review',
  add column if not exists reviewed_by text references public.profiles(uid) on delete set null,
  add column if not exists reviewed_at timestamptz,
  add column if not exists rejection_reason text;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'chapters_moderation_status_check'
      and conrelid = 'public.chapters'::regclass
  ) then
    alter table public.chapters
      add constraint chapters_moderation_status_check
      check (moderation_status in ('pending_review', 'approved', 'rejected', 'changes_requested'));
  end if;
end $$;

create index if not exists idx_chapters_work_id on public.chapters(work_id, chapter_number);
create index if not exists idx_chapters_moderation_status on public.chapters(moderation_status, work_id);
create index if not exists idx_chapters_reviewed_by on public.chapters(reviewed_by) where reviewed_by is not null;

-- 4. Image Fingerprints (SHA-256 + dHash duplicate/stolen manga detection)
create table if not exists public.page_fingerprints (
  id bigserial primary key,
  work_id text not null references public.works(id) on delete cascade,
  chapter_id text references public.chapters(id) on delete cascade,
  sha256 text not null,
  dhash text,
  created_at timestamptz not null default now()
);

create index if not exists idx_page_fingerprints_sha256 on public.page_fingerprints(sha256);
create index if not exists idx_page_fingerprints_dhash on public.page_fingerprints(dhash) where dhash is not null;
create index if not exists idx_page_fingerprints_work_id on public.page_fingerprints(work_id);
create index if not exists idx_page_fingerprints_chapter_id on public.page_fingerprints(chapter_id);

-- Duplicate check RPC (authenticated creators check hashes before/during publish)
create or replace function public.find_duplicate_fingerprints(
  p_sha256s text[],
  p_dhashes text[] default '{}',
  p_exclude_work_id text default null
)
returns table (
  matched_work_id text,
  matched_title text,
  match_type text
)
language sql
stable
security invoker
set search_path = ''
as $$
  select distinct
    pf.work_id as matched_work_id,
    coalesce(w.title, 'Existing Submitted Work') as matched_title,
    case
      when pf.sha256 = any(coalesce(p_sha256s, '{}')) then 'exact_sha256'
      else 'perceptual_dhash'
    end as match_type
  from public.page_fingerprints pf
  left join public.works w on w.id = pf.work_id
  where (select auth.jwt()) is not null
    and (p_exclude_work_id is null or pf.work_id <> p_exclude_work_id)
    and (
      pf.sha256 = any(coalesce(p_sha256s, '{}'))
      or (pf.dhash is not null and pf.dhash = any(coalesce(p_dhashes, '{}')))
    )
  limit 5;
$$;

revoke all on function public.find_duplicate_fingerprints(text[], text[], text) from public, anon;
grant execute on function public.find_duplicate_fingerprints(text[], text[], text) to authenticated;

-- 5. Moderation Audit Logs (2-5 reviewer team decisions & disclaimer tracking)
create table if not exists public.moderation_logs (
  id bigserial primary key,
  work_id text not null references public.works(id) on delete cascade,
  chapter_id text references public.chapters(id) on delete set null,
  reviewer_uid text not null references public.profiles(uid) on delete restrict,
  decision text not null check (decision in ('approved', 'rejected', 'changes_requested', 'claimed', 'released')),
  reason text,
  copyright_checked boolean not null default false,
  ownership_checked boolean not null default false,
  nsfw_checked boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_moderation_logs_work_id on public.moderation_logs(work_id, created_at desc);
create index if not exists idx_moderation_logs_reviewer_uid on public.moderation_logs(reviewer_uid);
create index if not exists idx_moderation_logs_chapter_id on public.moderation_logs(chapter_id) where chapter_id is not null;

-- Atomic team moderation RPC (claim, release, approve, reject, request changes)
create or replace function public.review_work_submission(
  p_work_id text,
  p_action text,
  p_reason text default null,
  p_copyright_checked boolean default false,
  p_ownership_checked boolean default false,
  p_nsfw_checked boolean default false
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_reviewer_uid text;
  v_reason text;
begin
  v_reviewer_uid := ((select auth.jwt()) ->> 'sub');
  if v_reviewer_uid is null or not public.is_moderator() then
    raise exception 'Moderator access required.';
  end if;

  if p_action not in ('claim', 'release', 'approved', 'rejected', 'changes_requested') then
    raise exception 'Invalid moderation action: %', p_action;
  end if;

  v_reason := nullif(trim(coalesce(p_reason, '')), '');

  if p_action = 'claim' then
    update public.works
    set claimed_by = v_reviewer_uid,
        claimed_at = now()
    where id = p_work_id
      and (claimed_by is null or claimed_by = v_reviewer_uid);

    insert into public.moderation_logs (work_id, reviewer_uid, decision, reason)
    values (p_work_id, v_reviewer_uid, 'claimed', 'Claimed for verification review');
    return;
  end if;

  if p_action = 'release' then
    update public.works
    set claimed_by = null,
        claimed_at = null
    where id = p_work_id
      and claimed_by = v_reviewer_uid;

    insert into public.moderation_logs (work_id, reviewer_uid, decision, reason)
    values (p_work_id, v_reviewer_uid, 'released', 'Released review claim');
    return;
  end if;

  if p_action = 'approved' then
    if not (p_copyright_checked and p_ownership_checked and p_nsfw_checked) then
      raise exception 'Copyright, ownership, and NSFW checks must all be ticked before approving.';
    end if;

    update public.works
    set moderation_status = 'approved',
        reviewed_by = v_reviewer_uid,
        reviewed_at = now(),
        rejection_reason = null,
        claimed_by = null,
        claimed_at = null
    where id = p_work_id;

    update public.chapters
    set moderation_status = 'approved',
        reviewed_by = v_reviewer_uid,
        reviewed_at = now(),
        rejection_reason = null
    where work_id = p_work_id
      and moderation_status = 'pending_review';
  else
    if v_reason is null then
      raise exception 'A rejection or revision reason is required.';
    end if;

    update public.works
    set moderation_status = p_action,
        reviewed_by = v_reviewer_uid,
        reviewed_at = now(),
        rejection_reason = v_reason,
        claimed_by = null,
        claimed_at = null
    where id = p_work_id;

    update public.chapters
    set moderation_status = p_action,
        reviewed_by = v_reviewer_uid,
        reviewed_at = now(),
        rejection_reason = v_reason
    where work_id = p_work_id
      and moderation_status = 'pending_review';
  end if;

  insert into public.moderation_logs (
    work_id,
    reviewer_uid,
    decision,
    reason,
    copyright_checked,
    ownership_checked,
    nsfw_checked
  )
  values (
    p_work_id,
    v_reviewer_uid,
    p_action,
    v_reason,
    p_copyright_checked,
    p_ownership_checked,
    p_nsfw_checked
  );
end;
$$;

revoke all on function public.review_work_submission(text, text, text, boolean, boolean, boolean) from public, anon;
grant execute on function public.review_work_submission(text, text, text, boolean, boolean, boolean) to authenticated;

-- 6. Reader Comments (readable before viewing approved works; insertable after viewing)
create table if not exists public.comments (
  id text primary key,
  work_id text not null references public.works(id) on delete cascade,
  user_uid text references public.profiles(uid) on delete set null,
  author_label text not null,
  body text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_comments_work_id on public.comments(work_id, created_at desc);
create index if not exists idx_comments_user_uid on public.comments(user_uid);

-- 7. User Ratings (1-5 stars per user per work; auto-aggregates into works)
create table if not exists public.ratings (
  work_id text not null references public.works(id) on delete cascade,
  user_uid text not null,
  stars integer not null check (stars between 1 and 5),
  updated_at timestamptz not null default now(),
  primary key (work_id, user_uid)
);

create or replace function public.sync_work_rating_aggregates()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_work_id text;
begin
  target_work_id := coalesce(new.work_id, old.work_id);
  update public.works w
  set
    rating_sum = coalesce((select sum(r.stars) from public.ratings r where r.work_id = target_work_id), 0),
    rating_count = coalesce((select count(*) from public.ratings r where r.work_id = target_work_id), 0)
  where w.id = target_work_id;
  return coalesce(new, old);
end;
$$;

drop trigger if exists trg_sync_work_rating on public.ratings;
create trigger trg_sync_work_rating
  after insert or update or delete on public.ratings
  for each row execute function public.sync_work_rating_aggregates();

-- 8. Chapter Unlocks (1 Ad = 1 Chapter View or 1 Download)
create table if not exists public.chapter_unlocks (
  user_uid text not null,
  work_id text not null references public.works(id) on delete cascade,
  chapter_id text not null references public.chapters(id) on delete cascade,
  unlock_type text not null check (unlock_type in ('view', 'download')),
  unlocked_via text not null check (unlocked_via in ('ad', 'plus')),
  created_at timestamptz not null default now(),
  primary key (user_uid, work_id, chapter_id, unlock_type)
);

create index if not exists idx_chapter_unlocks_chapter_id on public.chapter_unlocks(chapter_id);
create index if not exists idx_chapter_unlocks_work_id on public.chapter_unlocks(work_id);

-- Automatic atomic view/download increment when chapter_unlocks row is inserted
create or replace function public.sync_work_unlock_counters()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.unlock_type = 'view' then
    update public.works set views = views + 1 where id = new.work_id;
  elsif new.unlock_type = 'download' then
    update public.works set downloads = downloads + 1 where id = new.work_id;
  end if;
  return new;
end;
$$;

revoke execute on function public.sync_work_unlock_counters() from public, anon, authenticated;

drop trigger if exists trg_sync_work_unlock_counters on public.chapter_unlocks;
create trigger trg_sync_work_unlock_counters
  after insert on public.chapter_unlocks
  for each row execute function public.sync_work_unlock_counters();

-- 9. Rewarded Ad Revenue Events (funds month-end creator payouts)
create table if not exists public.ad_events (
  id bigserial primary key,
  user_uid text,
  work_id text references public.works(id) on delete set null,
  chapter_id text,
  action text not null check (action in ('view', 'download')),
  revenue_inr numeric(10, 2) not null default 12.50,
  billing_month text not null default to_char(now() at time zone 'UTC', 'YYYY-MM'),
  created_at timestamptz not null default now()
);

create index if not exists idx_ad_events_month on public.ad_events(billing_month);
create index if not exists idx_ad_events_work_id on public.ad_events(work_id);

-- Public aggregate ad count (exposes total ads watched without revealing user_uid or revenue_inr)
create table if not exists public.ad_stats (
  id integer primary key default 1 check (id = 1),
  total_ads_watched bigint not null default 0
);

insert into public.ad_stats (id, total_ads_watched)
values (1, coalesce((select count(*) from public.ad_events), 0))
on conflict (id) do nothing;

create or replace function public.sync_ad_stats_counter()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.ad_stats (id, total_ads_watched)
  values (1, 1)
  on conflict (id) do update
  set total_ads_watched = public.ad_stats.total_ads_watched + 1;
  return new;
end;
$$;

revoke execute on function public.sync_ad_stats_counter() from public, anon, authenticated;

drop trigger if exists trg_sync_ad_stats_counter on public.ad_events;
create trigger trg_sync_ad_stats_counter
  after insert on public.ad_events
  for each row execute function public.sync_ad_stats_counter();

-- 10. Purchase & Unlock History
create table if not exists public.purchases (
  id text primary key,
  user_uid text not null,
  title text not null,
  detail text not null,
  amount_label text not null,
  status text not null check (status in ('Completed', 'Cancelled', 'Ad-Unlocked')),
  created_at timestamptz not null default now()
);

create index if not exists idx_purchases_user on public.purchases(user_uid, created_at desc);

-- 11. Creator Publishing Terms & Conditions Acceptance Log
create table if not exists public.terms_acceptances (
  id bigserial primary key,
  user_uid text not null,
  work_id text references public.works(id) on delete set null,
  chapter_id text,
  terms_version text not null default '2026-12-19',
  accepted_at timestamptz not null default now()
);

alter table public.terms_acceptances
  alter column terms_version set default '2026-12-19';

create index if not exists idx_terms_acceptances_user on public.terms_acceptances(user_uid, accepted_at desc);
create index if not exists idx_terms_acceptances_work_id on public.terms_acceptances(work_id) where work_id is not null;

-- 12. Atomic view/download increment RPC (authenticated only)
create or replace function public.increment_work_counter(
  p_work_id text,
  p_action text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.jwt()) is null then
    raise exception 'Authentication required';
  end if;

  if p_action = 'view' then
    update public.works set views = views + 1 where id = p_work_id;
  elsif p_action = 'download' then
    update public.works set downloads = downloads + 1 where id = p_work_id;
  end if;
end;
$$;

revoke all on function public.increment_work_counter(text, text) from public;
grant execute on function public.increment_work_counter(text, text) to authenticated;

-- 13. Monthly Ad Pool Summary View (security_invoker preserves RLS; 82% net / 18% GST)
create or replace view public.monthly_ad_pool_summary
with (security_invoker = true)
as
select
  billing_month,
  count(*)::bigint as ads_watched,
  coalesce(sum(revenue_inr), 0)::numeric(12, 2) as gross_ad_revenue_inr,
  round(coalesce(sum(revenue_inr), 0) * 0.82, 2) as top_trending_net_pool_inr,
  round(coalesce(sum(revenue_inr), 0) * 0.18, 2) as statutory_gst_inr
from public.ad_events
group by billing_month;

-- ============================================================================
-- Row Level Security (RLS)
-- ============================================================================
alter table public.profiles enable row level security;
alter table public.works enable row level security;
alter table public.chapters enable row level security;
alter table public.page_fingerprints enable row level security;
alter table public.moderation_logs enable row level security;
alter table public.comments enable row level security;
alter table public.ratings enable row level security;
alter table public.chapter_unlocks enable row level security;
alter table public.ad_events enable row level security;
alter table public.ad_stats enable row level security;
alter table public.purchases enable row level security;
alter table public.terms_acceptances enable row level security;

-- Drop older policies safely before recreating
drop policy if exists "Public read profiles" on public.profiles;
drop policy if exists "Users read own profile" on public.profiles;
drop policy if exists "Public read works" on public.works;
drop policy if exists "Anon read approved works" on public.works;
drop policy if exists "Authenticated read approved own or moderated works" on public.works;
drop policy if exists "Public read chapters" on public.chapters;
drop policy if exists "Anon read approved chapters" on public.chapters;
drop policy if exists "Authenticated read approved own or moderated chapters" on public.chapters;
drop policy if exists "Creators insert own works" on public.works;
drop policy if exists "Creators update own works" on public.works;
drop policy if exists "Creators delete own works" on public.works;
drop policy if exists "Creators insert own chapters" on public.chapters;
drop policy if exists "Creators update own chapters" on public.chapters;
drop policy if exists "Creators delete own chapters" on public.chapters;
drop policy if exists "Moderators and creators read fingerprints" on public.page_fingerprints;
drop policy if exists "Creators insert own fingerprints" on public.page_fingerprints;
drop policy if exists "Moderators and creators read moderation logs" on public.moderation_logs;
drop policy if exists "Moderators insert moderation logs" on public.moderation_logs;
drop policy if exists "Public read comments" on public.comments;
drop policy if exists "Public read ad_events" on public.ad_events;
drop policy if exists "Moderators and owners read ad events" on public.ad_events;
drop policy if exists "Public read ad_stats" on public.ad_stats;
drop policy if exists "Users insert own profile" on public.profiles;
drop policy if exists "Users update own profile" on public.profiles;
drop policy if exists "Users insert own comments" on public.comments;
drop policy if exists "Users delete own comments" on public.comments;
drop policy if exists "Users read own ratings" on public.ratings;
drop policy if exists "Users insert own ratings" on public.ratings;
drop policy if exists "Users update own ratings" on public.ratings;
drop policy if exists "Users read own unlocks" on public.chapter_unlocks;
drop policy if exists "Users insert own unlocks" on public.chapter_unlocks;
drop policy if exists "Authenticated insert ad events" on public.ad_events;
drop policy if exists "Users read own purchases" on public.purchases;
drop policy if exists "Users insert own purchases" on public.purchases;
drop policy if exists "Users read own terms acceptances" on public.terms_acceptances;
drop policy if exists "Creators log terms acceptance" on public.terms_acceptances;

-- Profiles (owner-only read protects admin/moderator UIDs and user info)
create policy "Users read own profile" on public.profiles
  for select to authenticated
  using (((select auth.jwt()) ->> 'sub') = uid);

create policy "Users insert own profile" on public.profiles
  for insert to authenticated
  with check (((select auth.jwt()) ->> 'sub') = uid);

create policy "Users update own profile" on public.profiles
  for update to authenticated
  using (((select auth.jwt()) ->> 'sub') = uid)
  with check (((select auth.jwt()) ->> 'sub') = uid);

-- Works (public readers see approved works only; creators see own; 2-5 team moderators see all)
create policy "Anon read approved works" on public.works
  for select to anon
  using (moderation_status = 'approved');

create policy "Authenticated read approved own or moderated works" on public.works
  for select to authenticated
  using (
    moderation_status = 'approved'
    or ((select auth.jwt()) ->> 'sub') = author_uid
    or (select public.is_moderator())
  );

create policy "Creators insert own works" on public.works
  for insert to authenticated
  with check (
    ((select auth.jwt()) ->> 'sub') = author_uid
    and moderation_status = 'pending_review'
  );

create policy "Creators update own works" on public.works
  for update to authenticated
  using (((select auth.jwt()) ->> 'sub') = author_uid or (select public.is_moderator()))
  with check (((select auth.jwt()) ->> 'sub') = author_uid or (select public.is_moderator()));

create policy "Creators delete own works" on public.works
  for delete to authenticated
  using (((select auth.jwt()) ->> 'sub') = author_uid or (select public.is_moderator()));

-- Chapters
create policy "Anon read approved chapters" on public.chapters
  for select to anon
  using (
    moderation_status = 'approved'
    and exists (
      select 1 from public.works w
      where w.id = work_id and w.moderation_status = 'approved'
    )
  );

create policy "Authenticated read approved own or moderated chapters" on public.chapters
  for select to authenticated
  using (
    exists (
      select 1 from public.works w
      where w.id = work_id
        and (
          (w.moderation_status = 'approved' and chapters.moderation_status = 'approved')
          or w.author_uid = ((select auth.jwt()) ->> 'sub')
          or (select public.is_moderator())
        )
    )
  );

create policy "Creators insert own chapters" on public.chapters
  for insert to authenticated
  with check (
    moderation_status = 'pending_review'
    and exists (
      select 1 from public.works w
      where w.id = work_id and w.author_uid = ((select auth.jwt()) ->> 'sub')
    )
  );

create policy "Creators update own chapters" on public.chapters
  for update to authenticated
  using (
    (select public.is_moderator())
    or exists (
      select 1 from public.works w
      where w.id = work_id and w.author_uid = ((select auth.jwt()) ->> 'sub')
    )
  )
  with check (
    (select public.is_moderator())
    or exists (
      select 1 from public.works w
      where w.id = work_id and w.author_uid = ((select auth.jwt()) ->> 'sub')
    )
  );

create policy "Creators delete own chapters" on public.chapters
  for delete to authenticated
  using (
    (select public.is_moderator())
    or exists (
      select 1 from public.works w
      where w.id = work_id and w.author_uid = ((select auth.jwt()) ->> 'sub')
    )
  );

-- Page fingerprints
create policy "Moderators and creators read fingerprints" on public.page_fingerprints
  for select to authenticated
  using ((select auth.jwt()) is not null);

create policy "Creators insert own fingerprints" on public.page_fingerprints
  for insert to authenticated
  with check (
    exists (
      select 1 from public.works w
      where w.id = work_id and w.author_uid = ((select auth.jwt()) ->> 'sub')
    )
  );

-- Moderation logs
create policy "Moderators and creators read moderation logs" on public.moderation_logs
  for select to authenticated
  using (
    (select public.is_moderator())
    or exists (
      select 1 from public.works w
      where w.id = work_id and w.author_uid = ((select auth.jwt()) ->> 'sub')
    )
  );

create policy "Moderators insert moderation logs" on public.moderation_logs
  for insert to authenticated
  with check (
    (select public.is_moderator())
    and ((select auth.jwt()) ->> 'sub') = reviewer_uid
  );

-- Comments
create policy "Public read comments" on public.comments
  for select to anon, authenticated using (true);

create policy "Users insert own comments" on public.comments
  for insert to authenticated
  with check (((select auth.jwt()) ->> 'sub') = user_uid);

create policy "Users delete own comments" on public.comments
  for delete to authenticated
  using (((select auth.jwt()) ->> 'sub') = user_uid or (select public.is_moderator()));

-- Ratings
create policy "Users read own ratings" on public.ratings
  for select to authenticated
  using ((select auth.jwt() ->> 'sub') = user_uid);

create policy "Users insert own ratings" on public.ratings
  for insert to authenticated
  with check ((select auth.jwt() ->> 'sub') = user_uid);

create policy "Users update own ratings" on public.ratings
  for update to authenticated
  using ((select auth.jwt() ->> 'sub') = user_uid)
  with check ((select auth.jwt() ->> 'sub') = user_uid);

-- Chapter unlocks
create policy "Users read own unlocks" on public.chapter_unlocks
  for select to authenticated
  using ((select auth.jwt() ->> 'sub') = user_uid);

create policy "Users insert own unlocks" on public.chapter_unlocks
  for insert to authenticated
  with check ((select auth.jwt() ->> 'sub') = user_uid);

-- Ad events (rows & revenue private to owner/moderators; aggregate count exposed via ad_stats)
create policy "Moderators and owners read ad events" on public.ad_events
  for select to authenticated
  using (((select auth.jwt()) ->> 'sub') = user_uid or (select public.is_moderator()));

create policy "Authenticated insert ad events" on public.ad_events
  for insert to authenticated
  with check (((select auth.jwt()) ->> 'sub') = user_uid);

create policy "Public read ad_stats" on public.ad_stats
  for select to anon, authenticated using (true);

-- Purchases
create policy "Users read own purchases" on public.purchases
  for select to authenticated
  using ((select auth.jwt() ->> 'sub') = user_uid);

create policy "Users insert own purchases" on public.purchases
  for insert to authenticated
  with check ((select auth.jwt() ->> 'sub') = user_uid);

-- Terms acceptances
create policy "Users read own terms acceptances" on public.terms_acceptances
  for select to authenticated
  using ((select auth.jwt() ->> 'sub') = user_uid);

create policy "Creators log terms acceptance" on public.terms_acceptances
  for insert to authenticated
  with check ((select auth.jwt() ->> 'sub') = user_uid);

-- ============================================================================
-- Enable Supabase Realtime for live moderation queue, catalog & comments
-- ============================================================================
do $$
begin
  alter publication supabase_realtime add table public.works;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.chapters;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.comments;
exception when duplicate_object then null;
end $$;
