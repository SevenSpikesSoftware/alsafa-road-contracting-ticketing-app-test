-- =============================================================================
-- Profiles (replaces the Mongo `users` collection)
--
-- Credentials live in Supabase Auth (auth.users). This table holds the
-- app-specific fields: name, role, department, active.
--
-- Role and department are read from auth.users.raw_app_meta_data, which only
-- the service role can write. That stops users from choosing their own role at
-- sign-up (the old /api/auth/register route took `role` from the request body).
-- =============================================================================

create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  email       text not null unique,
  name        text not null,
  role        public.user_role not null default 'user',
  department  public.department,
  active      boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),

  constraint profiles_email_lowercase check (email = lower(email)),
  constraint profiles_email_format check (email ~ '^\S+@\S+\.\S+$'),
  constraint profiles_name_not_blank check (length(trim(name)) > 0)
);

comment on table public.profiles is 'App user profile, 1:1 with auth.users.';

create index profiles_role_active_idx on public.profiles (role, active);
create index profiles_department_idx on public.profiles (department);

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Role helpers used by RLS policies across all tables.
-- SECURITY DEFINER so they can read profiles without recursing into its RLS.
-- They return NULL / false for inactive users, which blocks deactivated
-- accounts the same way authMiddleware did.
-- ---------------------------------------------------------------------------
create or replace function public.current_user_role()
returns public.user_role
language sql
stable
security definer
set search_path = ''
as $$
  select p.role
  from public.profiles p
  where p.id = auth.uid() and p.active;
$$;

create or replace function public.current_user_department()
returns public.department
language sql
stable
security definer
set search_path = ''
as $$
  select p.department
  from public.profiles p
  where p.id = auth.uid() and p.active;
$$;

create or replace function public.is_active_user()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.current_user_role() is not null;
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(public.current_user_role() = 'admin', false);
$$;

-- Admin or engineer
create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(public.current_user_role() in ('admin', 'engineer'), false);
$$;

-- ---------------------------------------------------------------------------
-- Create a profile whenever an auth user is created.
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, name, role, department)
  values (
    new.id,
    lower(new.email),
    coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'name'), ''),
      split_part(new.email, '@', 1)
    ),
    coalesce((new.raw_app_meta_data ->> 'role')::public.user_role, 'user'),
    coalesce(
      (new.raw_app_meta_data ->> 'department')::public.department,
      (new.raw_user_meta_data ->> 'department')::public.department
    )
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();

-- Keep profiles.email in step when a user changes their email in Supabase Auth.
create or replace function public.handle_auth_user_email_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.profiles
  set email = lower(new.email)
  where id = new.id;
  return new;
end;
$$;

create trigger on_auth_user_email_changed
  after update of email on auth.users
  for each row
  when (old.email is distinct from new.email)
  execute function public.handle_auth_user_email_change();

-- ---------------------------------------------------------------------------
-- Only admins may change role, department, active or email.
-- Calls without a user (service role, SQL editor, the triggers above) skip
-- this check.
-- ---------------------------------------------------------------------------
create or replace function public.enforce_profile_update_rules()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if auth.uid() is null or public.is_admin() then
    return new;
  end if;

  if new.role       is distinct from old.role
  or new.department is distinct from old.department
  or new.active     is distinct from old.active
  or new.email      is distinct from old.email
  or new.id         is distinct from old.id then
    raise exception 'Only administrators can change role, department, status or email'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

create trigger profiles_enforce_update_rules
  before update on public.profiles
  for each row execute function public.enforce_profile_update_rules();

-- ---------------------------------------------------------------------------
-- RLS
-- Every signed-in active user can read profiles, because ticket, asset and
-- requisition screens show the names of the people involved.
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;

create policy "Active users can view profiles"
  on public.profiles for select
  to authenticated
  using (public.is_active_user() or id = auth.uid());

create policy "Users can update their own profile; admins any profile"
  on public.profiles for update
  to authenticated
  using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());

-- Inserts come from the auth trigger. Deletes come from deleting the auth
-- user; set active = false to deactivate someone instead.
