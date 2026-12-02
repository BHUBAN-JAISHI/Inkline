-- ============================================================================
-- Inkline PostgreSQL Schema for Supabase
-- Hardened with RLS, security_invoker views, search_path, and initplan auth checks
-- ============================================================================

-- 1. User Profiles (keyed by Firebase UID; username is immutable once set)
create table if not exists public.profiles (
  uid text primary key,
  username text unique not null check (username ~ '^[a-z0-9_]{3,20}$'),
  display_name text,
  writer_name text not null default 'Nova Ink',
  country text not null default 'Global',
  role text not null default 'reader' check (role in ('reader', 'writer')),
  is_plus_subscriber boolean not null default false,
  plus_expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Prevent changing username after account creation
create or replace function public.prevent_username_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.username is not null and new.username <> old.username then
    raise exception 'Profile username is permanent and cannot be changed.';
  end if;
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_prevent_username_change on public.profiles;
create trigger trg_prevent_username_change
  before update on public.profiles
  for each row execute function public.prevent_username_change();

-- 2. Published Works (Manga, Novels, Story Ideas)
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
  views bigint not null default 0,
  downloads bigint not null default 0,
  rating_sum bigint not null default 0,
  rating_count bigint not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_works_genre on public.works(genre);
create index if not exists idx_works_format on public.works(format);
create index if not exists idx_works_views on public.works(views desc);
create index if not exists idx_works_author_uid on public.works(author_uid);

-- 3. Chapters (pages JSONB array of Cloudflare R2 URLs for manga; text content for novels/ideas)
create table if not exists public.chapters (
  id text primary key,
  work_id text not null references public.works(id) on delete cascade,
  chapter_number integer not null,
  title text not null,
  pages jsonb,
  content text,
  created_at timestamptz not null default now()
);

create index if not exists idx_chapters_work_id on public.chapters(work_id, chapter_number);

-- 4. Reader Comments (readable before viewing; insertable after viewing)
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

-- 5. User Ratings (1-5 stars per user per work; auto-aggregates into works)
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

-- 6. Chapter Unlocks (1 Ad = 1 Chapter View or 1 Download; or Plus Subscription)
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

-- 7. Rewarded Ad Revenue Events (funds month-end creator payouts)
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

-- 8. Purchase & Subscription History (₹29/mo Inkline Plus, cancellations, downloads)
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

-- 9. Creator Publishing Terms & Conditions Acceptance Log (recorded before every upload)
create table if not exists public.terms_acceptances (
  id bigserial primary key,
  user_uid text not null,
  work_id text references public.works(id) on delete set null,
  chapter_id text,
  terms_version text not null default '2026-11-30',
  accepted_at timestamptz not null default now()
);

create index if not exists idx_terms_acceptances_user on public.terms_acceptances(user_uid, accepted_at desc);

-- 10. Atomic view/download increment RPC (authenticated only)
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

-- 11. Monthly Ad Pool Summary View (security_invoker preserves RLS; 82% net / 18% GST)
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
alter table public.comments enable row level security;
alter table public.ratings enable row level security;
alter table public.chapter_unlocks enable row level security;
alter table public.ad_events enable row level security;
alter table public.purchases enable row level security;
alter table public.terms_acceptances enable row level security;

-- Public read access for catalog discovery & pre-view comments
create policy "Public read profiles" on public.profiles
  for select to anon, authenticated using (true);

create policy "Public read works" on public.works
  for select to anon, authenticated using (true);

create policy "Public read chapters" on public.chapters
  for select to anon, authenticated using (true);

create policy "Public read comments" on public.comments
  for select to anon, authenticated using (true);

create policy "Public read ad_events" on public.ad_events
  for select to anon, authenticated using (true);

-- Profiles (Firebase Third-Party Auth JWT sub)
create policy "Users insert own profile" on public.profiles
  for insert to authenticated
  with check ((select auth.jwt() ->> 'sub') = uid);

create policy "Users update own profile" on public.profiles
  for update to authenticated
  using ((select auth.jwt() ->> 'sub') = uid)
  with check ((select auth.jwt() ->> 'sub') = uid);

-- Works
create policy "Creators insert own works" on public.works
  for insert to authenticated
  with check ((select auth.jwt() ->> 'sub') = author_uid);

create policy "Creators update own works" on public.works
  for update to authenticated
  using ((select auth.jwt() ->> 'sub') = author_uid)
  with check ((select auth.jwt() ->> 'sub') = author_uid);

create policy "Creators delete own works" on public.works
  for delete to authenticated
  using ((select auth.jwt() ->> 'sub') = author_uid);

-- Chapters
create policy "Creators insert own chapters" on public.chapters
  for insert to authenticated
  with check (
    exists (
      select 1 from public.works w
      where w.id = work_id and w.author_uid = (select auth.jwt() ->> 'sub')
    )
  );

create policy "Creators update own chapters" on public.chapters
  for update to authenticated
  using (
    exists (
      select 1 from public.works w
      where w.id = work_id and w.author_uid = (select auth.jwt() ->> 'sub')
    )
  )
  with check (
    exists (
      select 1 from public.works w
      where w.id = work_id and w.author_uid = (select auth.jwt() ->> 'sub')
    )
  );

create policy "Creators delete own chapters" on public.chapters
  for delete to authenticated
  using (
    exists (
      select 1 from public.works w
      where w.id = work_id and w.author_uid = (select auth.jwt() ->> 'sub')
    )
  );

-- Comments
create policy "Users insert own comments" on public.comments
  for insert to authenticated
  with check ((select auth.jwt() ->> 'sub') = user_uid);

create policy "Users delete own comments" on public.comments
  for delete to authenticated
  using ((select auth.jwt() ->> 'sub') = user_uid);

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

-- Ad events
create policy "Authenticated insert ad events" on public.ad_events
  for insert to authenticated
  with check ((select auth.jwt()) is not null);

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
