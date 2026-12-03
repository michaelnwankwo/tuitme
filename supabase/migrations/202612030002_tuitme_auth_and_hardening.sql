-- TuitMe Supabase Auth bootstrap and production hardening.
-- Apply after 202612030001_tuitme_init.sql.

-- 1) Create a profile when an app signup supplies matric metadata.
-- Admin/seed-created auth users without matric metadata are intentionally skipped.
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public, auth
as $$ declare
  metadata jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  requested_matric text;
  requested_role text;
  requested_name text;
begin
  if not (metadata ? 'matric_no') then
    return new;
  end if;

  requested_matric := upper(regexp_replace(btrim(metadata->>'matric_no'), '\s+', '', 'g'));
  if requested_matric is null or requested_matric !~ '^([A-Z0-9]+[/-])+[A-Z0-9]+$' then
    raise exception 'A valid matric/student ID is required' using errcode = '23514';
  end if;

  if exists (select 1 from public.profiles where matric_no = requested_matric) then
    raise exception 'This matric/student ID is already linked to another account'
      using errcode = '23505';
  end if;

  requested_role := lower(coalesce(metadata->>'role', 'student'));
  if requested_role not in ('student', 'tutor', 'both') then
    requested_role := 'student';
  end if;

  requested_name := coalesce(
    nullif(btrim(metadata->>'full_name'), ''),
    nullif(split_part(new.email, '@', 1), ''),
    'TuitMe Student'
  );
  if char_length(requested_name) < 2 then
    requested_name := 'TuitMe Student';
  end if;

  insert into public.profiles (
    id, full_name, matric_no, institution, department, level, role,
    verification_status, verified_at, bio, subjects, meetup_modes,
    campus_spot, rate_type, hourly_rate, is_available, is_admin
  ) values (
    new.id,
    left(requested_name, 100),
    requested_matric,
    left(coalesce(nullif(btrim(metadata->>'institution'), ''), 'Institution not provided'), 160),
    left(coalesce(nullif(btrim(metadata->>'department'), ''), 'Department not provided'), 120),
    left(coalesce(nullif(btrim(metadata->>'level'), ''), '100 Level'), 40),
    requested_role::public.campus_role,
    'pending',
    null,
    '',
    '{}',
    array['online'],
    '',
    'free',
    null,
    requested_role in ('tutor', 'both'),
    false
  );

  return new;
exception
  when unique_violation then
    raise exception 'This matric/student ID is already linked to another account'
      using errcode = '23505';
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();

revoke all on function public.handle_new_auth_user() from public;

-- 2) Safe member projection and private matric IDs.
-- RLS exposes verified rows only to verified members. Column privileges then
-- remove matric_no and is_admin from ordinary API roles. The security-invoker
-- view below therefore runs with the caller's RLS and column permissions.
create or replace view public.member_profiles
with (security_invoker = true, security_barrier = true) as
  select
    id, full_name, institution, department, level, role,
    verification_status, verified_at, bio, subjects, meetup_modes,
    campus_spot, rate_type, hourly_rate, is_available, created_at, updated_at
  from public.profiles
  where verification_status = 'verified';

revoke all on public.member_profiles from public, anon, authenticated;
grant select on public.member_profiles to authenticated;

create or replace function public.get_my_profile()
returns setof public.profiles
language sql
stable
security definer
set search_path = public
as $$ select * from public.profiles where id = auth.uid() $$;

revoke all on function public.get_my_profile() from public;
grant execute on function public.get_my_profile() to authenticated;

drop policy if exists profiles_read_authenticated on public.profiles;
drop policy if exists profiles_read_own_or_admin on public.profiles;
drop policy if exists profiles_read_verified_directory on public.profiles;

create policy profiles_read_own_or_admin on public.profiles
  for select to authenticated
  using (id = auth.uid() or public.is_admin());

create policy profiles_read_verified_directory on public.profiles
  for select to authenticated
  using (public.is_verified() and verification_status = 'verified');

-- Table-level SELECT is deliberately not granted: it would include matric_no.
-- Own private data is available through get_my_profile(); directory reads use
-- member_profiles or an explicit list of the safe columns granted below.
revoke all on public.profiles from anon, authenticated;
grant select (
  id, full_name, institution, department, level, role,
  verification_status, verified_at, bio, subjects, meetup_modes,
  campus_spot, rate_type, hourly_rate, is_available, created_at, updated_at
) on public.profiles to authenticated;
grant insert on public.profiles to authenticated;
grant update (
  full_name, institution, department, level, role, bio, subjects,
  meetup_modes, campus_spot, rate_type, hourly_rate, is_available, updated_at
) on public.profiles to authenticated;

-- 3) A definer predicate lets the match policy verify a tutor without exposing
-- the base profiles table to other users.
create or replace function public.is_available_tutor(target_tutor uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$ select exists (
  select 1 from public.profiles
  where id = target_tutor
    and verification_status = 'verified'
    and role in ('tutor', 'both')
    and is_available
    and not is_admin
) $$;

revoke all on function public.is_available_tutor(uuid) from public;
grant execute on function public.is_available_tutor(uuid) to authenticated;

drop policy if exists matches_insert_verified_requester on public.match_requests;
create policy matches_insert_verified_requester on public.match_requests
  for insert to authenticated
  with check (
    requester_id = auth.uid()
    and status = 'pending'
    and public.is_verified()
    and public.is_available_tutor(tutor_id)
  );

-- 4) Explicit administrative/registrar verification path for real campus IDs.
create or replace function public.admin_set_verification(
  target_profile uuid,
  new_status public.id_verification_status
)
returns public.profiles
language plpgsql
security definer
set search_path = public
as $$ declare
  result public.profiles;
begin
  if not public.is_admin() then
    raise exception 'Administrator privileges required' using errcode = '42501';
  end if;

  update public.profiles
    set verification_status = new_status,
        verified_at = case when new_status = 'verified' then now() else null end,
        updated_at = now()
    where id = target_profile
    returning * into result;

  if result.id is null then
    raise exception 'Profile not found' using errcode = 'P0002';
  end if;

  return result;
end $$;

revoke all on function public.admin_set_verification(uuid, public.id_verification_status) from public;
grant execute on function public.admin_set_verification(uuid, public.id_verification_status) to authenticated;

create or replace function public.admin_list_pending_verifications()
returns table (
  id uuid,
  full_name text,
  matric_no text,
  institution text,
  department text,
  level text,
  created_at timestamptz
)
language plpgsql
stable
security definer
set search_path = public
as $$ begin
  if not public.is_admin() then
    raise exception 'Administrator privileges required' using errcode = '42501';
  end if;

  return query
    select p.id, p.full_name, p.matric_no, p.institution,
           p.department, p.level, p.created_at
    from public.profiles p
    where p.verification_status = 'pending'
    order by p.created_at;
end $$;

revoke all on function public.admin_list_pending_verifications() from public;
grant execute on function public.admin_list_pending_verifications() to authenticated;

-- 5) Make Realtime enrollment safe even if one table was added previously.
do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = 'general_messages'
    ) then
      alter publication supabase_realtime add table public.general_messages;
    end if;

    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = 'match_requests'
    ) then
      alter publication supabase_realtime add table public.match_requests;
    end if;
  end if;
end $$;

comment on view public.member_profiles is
  'Security-invoker verified-member directory. Omits private matric_no and is_admin; use get_match_contact for accepted-session email.';
comment on function public.handle_new_auth_user() is
  'Creates a pending profile from Supabase Auth raw_user_meta_data keys: matric_no, full_name, institution, department, level, role.';