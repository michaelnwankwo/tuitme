-- TuitMe completed-session ratings and Bayesian top-rated tutor ranking.
-- Apply after 202612030002_tuitme_auth_and_hardening.sql.

-- 1) Denormalized rating summary on tutor profiles for fast discovery sorting.
alter table public.profiles
  add column if not exists avg_rating numeric(3,2) not null default 0
    check (avg_rating >= 0 and avg_rating <= 5),
  add column if not exists rating_count integer not null default 0
    check (rating_count >= 0),
  add column if not exists ranking_score numeric(6,4) not null default 4.6
    check (ranking_score >= 0 and ranking_score <= 5);

create index if not exists profiles_top_rated_idx
  on public.profiles (ranking_score desc, rating_count desc);

-- Keep the safe directory projection in sync with the new summary fields.
create or replace view public.member_profiles
with (security_invoker = true, security_barrier = true) as
  select
    id, full_name, institution, department, level, role,
    verification_status, verified_at, bio, subjects, meetup_modes,
    campus_spot, rate_type, hourly_rate, is_available, created_at, updated_at,
    avg_rating, rating_count, ranking_score
  from public.profiles
  where verification_status = 'verified';

revoke all on public.member_profiles from public, anon, authenticated;
grant select on public.member_profiles to authenticated;

-- 002 deliberately grants explicit profile columns; add only the safe summary.
grant select (avg_rating, rating_count, ranking_score) on public.profiles to authenticated;

-- 2) One authentic rating per completed session and reviewer.
create table if not exists public.session_ratings (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.match_requests(id) on delete cascade,
  reviewer_id uuid not null references public.profiles(id) on delete cascade,
  tutor_id uuid not null references public.profiles(id) on delete cascade,
  stars integer not null check (stars between 1 and 5),
  note text not null default '' check (char_length(note) <= 200),
  created_at timestamptz not null default now(),
  constraint session_ratings_unique_session_reviewer unique (request_id, reviewer_id),
  constraint session_ratings_not_self check (reviewer_id <> tutor_id)
);

create index if not exists session_ratings_tutor_idx
  on public.session_ratings (tutor_id, created_at desc);
create index if not exists session_ratings_reviewer_idx
  on public.session_ratings (reviewer_id, created_at desc);

-- 3) Recompute avg_rating, rating_count, and the Bayesian ranking score.
-- C = 4.6 baseline, m = 3 confidence weight. Unrated tutors score C.
create or replace function public.recompute_tutor_rating(target_tutor uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$ declare
  total_ratings integer;
  average_stars numeric;
begin
  select count(*), coalesce(avg(stars), 0)
    into total_ratings, average_stars
  from public.session_ratings
  where tutor_id = target_tutor;

  update public.profiles
    set rating_count = total_ratings,
        avg_rating = round(average_stars, 2),
        ranking_score = round(
          (total_ratings * average_stars + 3 * 4.6) / (total_ratings + 3),
          4
        )
    where id = target_tutor;
end $$;

revoke all on function public.recompute_tutor_rating(uuid) from public;

create or replace function public.sync_tutor_rating()
returns trigger
language plpgsql
security definer
set search_path = public
as $$ begin
  if tg_op = 'DELETE' then
    perform public.recompute_tutor_rating(old.tutor_id);
    return old;
  end if;

  perform public.recompute_tutor_rating(new.tutor_id);
  if tg_op = 'UPDATE' and old.tutor_id <> new.tutor_id then
    perform public.recompute_tutor_rating(old.tutor_id);
  end if;
  return new;
end $$;

drop trigger if exists sync_tutor_rating_trigger on public.session_ratings;
create trigger sync_tutor_rating_trigger
  after insert or update or delete on public.session_ratings
  for each row execute function public.sync_tutor_rating();

-- 4) Enforce completed-session authenticity even for privileged writers.
create or replace function public.validate_session_rating()
returns trigger
language plpgsql
security definer
set search_path = public
as $$ declare
  match public.match_requests;
begin
  new.note := btrim(new.note);

  select * into match from public.match_requests where id = new.request_id;
  if match.id is null then
    raise exception 'Session request not found' using errcode = 'P0002';
  end if;
  if match.status <> 'completed' then
    raise exception 'Ratings are allowed only after the session is completed'
      using errcode = '23514';
  end if;
  if new.reviewer_id <> match.requester_id then
    raise exception 'Only the requesting student can rate this session'
      using errcode = '42501';
  end if;
  if new.tutor_id <> match.tutor_id then
    raise exception 'The rated tutor must match the completed session'
      using errcode = '23514';
  end if;
  return new;
end $$;

drop trigger if exists validate_session_rating_trigger on public.session_ratings;
create trigger validate_session_rating_trigger
  before insert or update on public.session_ratings
  for each row execute function public.validate_session_rating();

-- 5) RLS: verified members may read feedback; only the requester of a
-- completed session may insert; ratings are immutable (no update/delete).
-- A definer predicate avoids column shadowing inside the policy subquery.
create or replace function public.can_rate_session(
  target_request uuid,
  target_tutor uuid
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$ select exists (
  select 1 from public.match_requests mr
  where mr.id = target_request
    and mr.requester_id = auth.uid()
    and mr.tutor_id = target_tutor
    and mr.status = 'completed'
) $$;

revoke all on function public.can_rate_session(uuid, uuid) from public;
grant execute on function public.can_rate_session(uuid, uuid) to authenticated;

alter table public.session_ratings enable row level security;

drop policy if exists ratings_read_verified on public.session_ratings;
create policy ratings_read_verified on public.session_ratings
  for select to authenticated
  using (public.is_verified());

drop policy if exists ratings_insert_completed_requester on public.session_ratings;
create policy ratings_insert_completed_requester on public.session_ratings
  for insert to authenticated
  with check (
    reviewer_id = auth.uid()
    and public.is_verified()
    and public.can_rate_session(request_id, tutor_id)
  );

revoke all on public.session_ratings from public, anon, authenticated;
grant select, insert on public.session_ratings to authenticated;

comment on table public.session_ratings is
  'One immutable 1-5 star rating per completed session, written by its requesting student.';
comment on column public.profiles.ranking_score is
  'Bayesian weighted score: (rating_count * avg_rating + 3 * 4.6) / (rating_count + 3).';
