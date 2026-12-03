-- TuitMe production schema
-- Weekly hall reset: Monday 00:00 Africa/Lagos (WAT, UTC+1).

create extension if not exists pgcrypto;

do $$ begin
  create type public.campus_role as enum ('student', 'tutor', 'both');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.id_verification_status as enum ('pending', 'verified');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.match_status as enum ('pending', 'accepted', 'declined', 'completed', 'cancelled');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.hall_post_kind as enum ('shoutout', 'need_tutor', 'offering_help');
exception when duplicate_object then null; end $$;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null check (char_length(btrim(full_name)) between 2 and 100),
  matric_no text not null unique,
  institution text not null check (char_length(btrim(institution)) between 2 and 160),
  department text not null check (char_length(btrim(department)) between 2 and 120),
  level text not null check (char_length(btrim(level)) between 1 and 40),
  role public.campus_role not null default 'student',
  verification_status public.id_verification_status not null default 'pending',
  verified_at timestamptz,
  bio text not null default '' check (char_length(bio) <= 500),
  subjects text[] not null default '{}',
  meetup_modes text[] not null default '{online}' check (
    meetup_modes <@ array['in_person', 'online', 'study_group']::text[]
  ),
  campus_spot text not null default '' check (char_length(campus_spot) <= 140),
  rate_type text not null default 'free' check (rate_type in ('free', 'paid')),
  hourly_rate numeric(10,2) check (hourly_rate is null or hourly_rate >= 0),
  is_available boolean not null default true,
  is_admin boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_matric_normalized check (matric_no = upper(btrim(matric_no))),
  constraint profiles_matric_format check (matric_no ~ '^([A-Z0-9]+[/-])+[A-Z0-9]+$'),
  constraint profiles_rate_consistency check (
    (rate_type = 'free' and hourly_rate is null) or
    (rate_type = 'paid' and hourly_rate is not null)
  )
);

create unique index if not exists profiles_matric_no_key on public.profiles (upper(btrim(matric_no)));
create index if not exists profiles_discovery_idx
  on public.profiles (verification_status, role, is_available);
create index if not exists profiles_subjects_gin_idx on public.profiles using gin (subjects);

create table if not exists public.match_requests (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.profiles(id) on delete cascade,
  tutor_id uuid not null references public.profiles(id) on delete cascade,
  course_code text not null check (course_code = upper(btrim(course_code)) and char_length(course_code) between 2 and 24),
  topic text not null default '' check (char_length(topic) <= 160),
  mode text not null check (mode in ('in_person', 'online', 'study_group')),
  message text not null default '' check (char_length(message) <= 500),
  preferred_date date not null,
  preferred_time time not null,
  duration_minutes integer not null default 60 check (duration_minutes between 15 and 240),
  status public.match_status not null default 'pending',
  response_note text not null default '' check (char_length(response_note) <= 300),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint match_not_self check (requester_id <> tutor_id)
);

create index if not exists match_requests_requester_idx
  on public.match_requests (requester_id, status, created_at desc);
create index if not exists match_requests_tutor_idx
  on public.match_requests (tutor_id, status, created_at desc);

create table if not exists public.general_messages (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  kind public.hall_post_kind not null default 'shoutout',
  course_code text not null default '' check (
    course_code = '' or
    (course_code = upper(btrim(course_code)) and char_length(course_code) between 2 and 24)
  ),
  body text not null check (char_length(btrim(body)) between 1 and 280),
  is_pinned boolean not null default false,
  is_system boolean not null default false,
  created_at timestamptz not null default now(),
  expires_at timestamptz,
  constraint general_messages_expiry_check check (
    (is_pinned and expires_at is null) or
    (not is_pinned and expires_at is not null)
  )
);

create index if not exists general_messages_live_idx
  on public.general_messages (expires_at, created_at desc);
create index if not exists general_messages_course_idx
  on public.general_messages (course_code, created_at desc);

-- Returns the next strictly future Monday 00:00 in Africa/Lagos.
create or replace function public.next_weekly_hall_reset(from_ts timestamptz default now())
returns timestamptz
language sql
stable
set search_path = public
as $$ select (date_trunc('week', from_ts at time zone 'Africa/Lagos') + interval '7 days')
          at time zone 'Africa/Lagos' $$;

alter table public.general_messages
  alter column expires_at set default public.next_weekly_hall_reset();

create or replace function public.is_verified()
returns boolean
language sql
stable
security definer
set search_path = public
as $$ select exists (
  select 1 from public.profiles
  where id = auth.uid() and verification_status = 'verified'
) $$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$ select exists (
  select 1 from public.profiles where id = auth.uid() and is_admin
) $$;

create or replace function public.normalize_profile_fields()
returns trigger
language plpgsql
set search_path = public
as $$ begin
  new.full_name := btrim(new.full_name);
  new.matric_no := upper(regexp_replace(btrim(new.matric_no), '\s+', '', 'g'));
  new.institution := btrim(new.institution);
  new.department := btrim(new.department);
  new.level := btrim(new.level);
  new.updated_at := now();
  return new;
end $$;

create or replace function public.protect_profile_verification()
returns trigger
language plpgsql
security definer
set search_path = public
as $$ begin
  -- The narrowly-scoped demo verification function sets this transaction-local
  -- flag only after it has checked the caller's DEMO-/TEST- matric ID.
  if current_setting('tuitme.allow_verification', true) = 'on' then
    return new;
  end if;

  if auth.uid() is not null and not public.is_admin() then
    if tg_op = 'INSERT' then
      new.verification_status := 'pending';
      new.verified_at := null;
      new.is_admin := false;
    else
      new.matric_no := old.matric_no;
      new.verification_status := old.verification_status;
      new.verified_at := old.verified_at;
      new.is_admin := old.is_admin;
      new.created_at := old.created_at;
    end if;
  end if;
  return new;
end $$;

create or replace function public.normalize_match_fields()
returns trigger
language plpgsql
set search_path = public
as $$ begin
  new.course_code := upper(btrim(new.course_code));
  new.topic := btrim(new.topic);
  new.message := btrim(new.message);
  new.response_note := btrim(new.response_note);
  new.updated_at := now();
  return new;
end $$;

create or replace function public.guard_match_transition()
returns trigger
language plpgsql
set search_path = public
as $$ begin
  if new.requester_id <> old.requester_id
    or new.tutor_id <> old.tutor_id
    or new.course_code <> old.course_code
    or new.preferred_date <> old.preferred_date
    or new.preferred_time <> old.preferred_time then
    raise exception 'Core session request fields are immutable';
  end if;

  if new.status = old.status then
    return new;
  end if;

  if old.status = 'pending' and new.status in ('accepted', 'declined')
    and auth.uid() = old.tutor_id then
    return new;
  end if;

  if old.status = 'pending' and new.status = 'cancelled'
    and auth.uid() = old.requester_id then
    return new;
  end if;

  if old.status = 'accepted' and new.status = 'completed'
    and auth.uid() in (old.requester_id, old.tutor_id) then
    return new;
  end if;

  if old.status = 'accepted' and new.status = 'cancelled'
    and auth.uid() = old.requester_id then
    return new;
  end if;

  raise exception 'Invalid match transition from % to % for this user', old.status, new.status;
end $$;

create or replace function public.normalize_hall_message()
returns trigger
language plpgsql
set search_path = public
as $$ begin
  new.body := btrim(new.body);
  new.course_code := upper(btrim(new.course_code));
  if not new.is_pinned then
    -- Clients cannot extend a post beyond the current weekly cycle.
    new.expires_at := public.next_weekly_hall_reset();
  else
    new.expires_at := null;
  end if;
  return new;
end $$;

drop trigger if exists normalize_profile_fields_trigger on public.profiles;
create trigger normalize_profile_fields_trigger
  before insert or update on public.profiles
  for each row execute function public.normalize_profile_fields();

drop trigger if exists protect_profile_verification_trigger on public.profiles;
create trigger protect_profile_verification_trigger
  before insert or update on public.profiles
  for each row execute function public.protect_profile_verification();

drop trigger if exists normalize_match_fields_trigger on public.match_requests;
create trigger normalize_match_fields_trigger
  before insert or update on public.match_requests
  for each row execute function public.normalize_match_fields();

drop trigger if exists guard_match_transition_trigger on public.match_requests;
create trigger guard_match_transition_trigger
  before update on public.match_requests
  for each row execute function public.guard_match_transition();

drop trigger if exists normalize_hall_message_trigger on public.general_messages;
create trigger normalize_hall_message_trigger
  before insert or update on public.general_messages
  for each row execute function public.normalize_hall_message();

-- One-tap verification is intentionally limited to DEMO-/TEST- IDs in production.
create or replace function public.verify_demo_matric()
returns public.profiles
language plpgsql
security definer
set search_path = public
as $$ declare
  result public.profiles;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  perform set_config('tuitme.allow_verification', 'on', true);

  update public.profiles
    set verification_status = 'verified', verified_at = now(), updated_at = now()
    where id = auth.uid()
      and (matric_no like 'DEMO-%' or matric_no like 'TEST-%')
    returning * into result;

  if result.id is null then
    raise exception 'One-tap verification is only available for DEMO-* or TEST-* IDs';
  end if;

  return result;
end $$;

-- Returns only the counterpart's contact details, and only after acceptance.
create or replace function public.get_match_contact(request_id uuid)
returns table(contact_name text, contact_email text, campus_spot text)
language plpgsql
stable
security definer
set search_path = public, auth
as $$ begin
  return query
    select p.full_name, u.email::text, p.campus_spot
    from public.match_requests mr
    join public.profiles p on p.id = case
      when auth.uid() = mr.requester_id then mr.tutor_id
      else mr.requester_id
    end
    join auth.users u on u.id = p.id
    where mr.id = request_id
      and auth.uid() in (mr.requester_id, mr.tutor_id)
      and mr.status in ('accepted', 'completed');
end $$;

create or replace function public.purge_expired_hall_messages()
returns integer
language plpgsql
security definer
set search_path = public
as $$ declare
  deleted_count integer;
begin
  delete from public.general_messages
  where not is_pinned and expires_at <= now();
  get diagnostics deleted_count = row_count;
  return deleted_count;
end $$;

alter table public.profiles enable row level security;
alter table public.match_requests enable row level security;
alter table public.general_messages enable row level security;

drop policy if exists profiles_read_authenticated on public.profiles;
create policy profiles_read_authenticated on public.profiles
  for select to authenticated using (true);

drop policy if exists profiles_insert_own on public.profiles;
create policy profiles_insert_own on public.profiles
  for insert to authenticated with check (id = auth.uid());

drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists matches_read_participants on public.match_requests;
create policy matches_read_participants on public.match_requests
  for select to authenticated
  using (auth.uid() in (requester_id, tutor_id));

drop policy if exists matches_insert_verified_requester on public.match_requests;
create policy matches_insert_verified_requester on public.match_requests
  for insert to authenticated
  with check (
    requester_id = auth.uid()
    and status = 'pending'
    and public.is_verified()
    and exists (
      select 1 from public.profiles p
      where p.id = tutor_id
        and p.verification_status = 'verified'
        and p.role in ('tutor', 'both')
    )
  );

drop policy if exists matches_update_participants on public.match_requests;
create policy matches_update_participants on public.match_requests
  for update to authenticated
  using (auth.uid() in (requester_id, tutor_id))
  with check (auth.uid() in (requester_id, tutor_id));

drop policy if exists hall_read_verified_live on public.general_messages;
create policy hall_read_verified_live on public.general_messages
  for select to authenticated
  using (public.is_verified() and (is_pinned or expires_at > now()));

drop policy if exists hall_insert_verified_author on public.general_messages;
create policy hall_insert_verified_author on public.general_messages
  for insert to authenticated
  with check (
    author_id = auth.uid()
    and public.is_verified()
    and (not is_pinned or public.is_admin())
    and (not is_system or public.is_admin())
    and (
      (is_pinned and expires_at is null) or
      (not is_pinned and expires_at > now() and expires_at <= public.next_weekly_hall_reset())
    )
  );

drop policy if exists hall_delete_own_or_admin on public.general_messages;
create policy hall_delete_own_or_admin on public.general_messages
  for delete to authenticated
  using (author_id = auth.uid() or public.is_admin());

revoke all on public.profiles from anon, authenticated;
revoke all on public.match_requests from anon, authenticated;
revoke all on public.general_messages from anon, authenticated;

grant select, insert on public.profiles to authenticated;
grant update (
  full_name, institution, department, level, role, bio, subjects,
  meetup_modes, campus_spot, rate_type, hourly_rate, is_available, updated_at
) on public.profiles to authenticated;

grant select, insert on public.match_requests to authenticated;
grant update (status, response_note, updated_at) on public.match_requests to authenticated;
grant select, insert, delete on public.general_messages to authenticated;

revoke all on function public.verify_demo_matric() from public;
revoke all on function public.get_match_contact(uuid) from public;
revoke all on function public.purge_expired_hall_messages() from public;
grant execute on function public.verify_demo_matric() to authenticated;
grant execute on function public.get_match_contact(uuid) to authenticated;
grant execute on function public.purge_expired_hall_messages() to service_role;

-- Realtime is optional; the local runtime also synchronizes through polling/BroadcastChannel.
do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.general_messages;
    alter publication supabase_realtime add table public.match_requests;
  end if;
exception when duplicate_object then null; end $$;

-- Supabase normally runs pg_cron in UTC: Sunday 23:00 UTC = Monday 00:00 WAT.
-- pg_cron is optional for correctness: RLS always hides expired rows. A missing
-- or unprivileged extension must not make the core schema migration fail.
do $$ begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    begin
      create extension if not exists pg_cron;
    exception when others then
      raise notice 'pg_cron could not be enabled: %. Enable it in Supabase and schedule the purge manually.', sqlerrm;
    end;

    if exists (select 1 from pg_extension where extname = 'pg_cron') then
      begin
        if not exists (select 1 from cron.job where jobname = 'tuitme-weekly-hall-purge') then
          perform cron.schedule(
            'tuitme-weekly-hall-purge',
            '0 23 * * 0',
            'select public.purge_expired_hall_messages()'
          );
        end if;
      exception when others then
        raise notice 'pg_cron schedule could not be created: %. Schedule the purge manually.', sqlerrm;
      end;
    end if;
  else
    raise notice 'pg_cron is unavailable. Expired rows stay hidden by RLS; schedule public.purge_expired_hall_messages() with an external trusted scheduler.';
  end if;
end $$;

comment on table public.general_messages is
  'Text-only weekly campus hall. Reads filter expires_at; pg_cron permanently purges unpinned expired rows.';