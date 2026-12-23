-- =============================================================================
-- Staff directory (employees)
-- Everyone named in the IT registers' USER NAME columns, as one row each, so a
-- person's laptop, monitor, phone and Office licence link to the same record.
--
-- Employees are not app logins: most staff have no account (and the registers
-- have no e-mail addresses). profile_id links an employee to their login once
-- they have one; they then see the devices issued to them.
--
-- Employee codes are not unique: in the registers a few codes carry two
-- different people. employee_review lists those and look-alike names, and
-- merge_employees() combines two rows that turn out to be one person.
-- =============================================================================

create extension if not exists pg_trgm with schema extensions;

-- "John  Smith." -> "JOHN SMITH"
create or replace function public.normalize_person_name(p_name text)
returns text
language sql
immutable
set search_path = ''
as $$
  select nullif(trim(regexp_replace(upper(coalesce(p_name, '')), '[^A-Z]+', ' ', 'g')), '');
$$;

create table public.employees (
  id             uuid primary key default gen_random_uuid(),
  employee_code  text,                   -- e.g. SS14, 1504; not unique, see above
  full_name      text not null,
  other_names    text[] not null default '{}',  -- other spellings seen in the registers
  designation    text,
  location       text,                   -- usual site
  is_shared      boolean not null default false, -- a team, consultant, client or stock holder, not one employee
  profile_id     uuid unique references public.profiles (id) on delete set null,
  active         boolean not null default true,
  notes          text,
  created_by     uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),

  constraint employees_full_name_not_blank check (length(trim(full_name)) > 0),
  constraint employees_code_not_blank check (employee_code is null or length(trim(employee_code)) > 0)
);

create index employees_code_idx on public.employees (upper(employee_code)) where employee_code is not null;
create index employees_name_idx on public.employees (public.normalize_person_name(full_name));
create index employees_name_trgm_idx on public.employees using gin (full_name extensions.gin_trgm_ops);
create index employees_other_names_idx on public.employees using gin (other_names);

create trigger employees_set_updated_at
  before update on public.employees
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Links from devices, holder history and licences
-- ---------------------------------------------------------------------------
alter table public.assets add column employee_id uuid references public.employees (id) on delete set null;
alter table public.asset_assignments add column employee_id uuid references public.employees (id) on delete set null;
alter table public.software_licenses add column employee_id uuid references public.employees (id) on delete set null;

create index assets_employee_idx on public.assets (employee_id) where employee_id is not null;
create index asset_assignments_employee_idx on public.asset_assignments (employee_id) where employee_id is not null;
create index software_licenses_employee_idx on public.software_licenses (employee_id) where employee_id is not null;

-- Finds the employee a holder name / code refers to, or adds them to the
-- directory. By code first (picking the closest name when a code is shared),
-- then by an exact name or known spelling.
create or replace function public.find_or_create_employee(p_name text, p_code text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text := nullif(trim(p_name), '');
  v_code text := nullif(upper(trim(p_code)), '');
  v_norm text := public.normalize_person_name(p_name);
  v_id   uuid;
begin
  if v_name is null and v_code is null then
    return null;
  end if;

  if v_code is not null then
    select e.id into v_id
    from public.employees e
    where upper(e.employee_code) = v_code
    order by extensions.similarity(public.normalize_person_name(e.full_name), coalesce(v_norm, '')) desc, e.created_at
    limit 1;
  end if;

  if v_id is null and v_norm is not null then
    v_id := (
      select (array_agg(e.id))[1]
      from public.employees e
      where public.normalize_person_name(e.full_name) = v_norm
         or exists (select 1 from unnest(e.other_names) n where public.normalize_person_name(n) = v_norm)
      having count(*) = 1
    );
  end if;

  if v_id is not null then
    -- Remember a new spelling.
    if v_name is not null then
      update public.employees e
      set other_names = array_append(e.other_names, v_name)
      where e.id = v_id
        and public.normalize_person_name(e.full_name) <> v_norm
        and not exists (select 1 from unnest(e.other_names) n where public.normalize_person_name(n) = v_norm);
    end if;
    return v_id;
  end if;

  if v_name is null then
    return null; -- a code we have never seen, with no name to file it under
  end if;

  insert into public.employees (employee_code, full_name, is_shared)
  values (
    v_code,
    v_name,
    v_name ~* '\m(TEAM|CONSULTANTS?|STOCK|DEPT|DEPARTMENT|OFFICE|CLIENT|PROJECTS?|SECTION|STORE)\M'
  )
  returning id into v_id;
  return v_id;
end;
$$;

-- Only the triggers below use it; signed-in users cannot call it directly.
revoke execute on function public.find_or_create_employee(text, text) from public, anon, authenticated;

-- Devices: keep employee_id in step with the holder written on the device.
create or replace function public.link_asset_employee()
returns trigger
language plpgsql
security definer -- may add a person to the directory
set search_path = ''
as $$
begin
  new.holder_name := nullif(trim(new.holder_name), '');
  new.holder_employee_code := nullif(trim(new.holder_employee_code), '');

  -- The holder text changed but the link did not: work it out again.
  if tg_op = 'UPDATE'
     and new.employee_id is not distinct from old.employee_id
     and (new.holder_name is distinct from old.holder_name
          or new.holder_employee_code is distinct from old.holder_employee_code
          or new.assigned_to is distinct from old.assigned_to) then
    new.employee_id := null;
  end if;

  if new.employee_id is null then
    if new.holder_name is not null or new.holder_employee_code is not null then
      new.employee_id := public.find_or_create_employee(new.holder_name, new.holder_employee_code);
    elsif new.assigned_to is not null then
      new.employee_id := (select e.id from public.employees e where e.profile_id = new.assigned_to);
    end if;
  elsif new.holder_name is null then
    -- Linked by id only: show the person's name on the device too.
    select e.full_name, coalesce(new.holder_employee_code, e.employee_code)
    into new.holder_name, new.holder_employee_code
    from public.employees e
    where e.id = new.employee_id;
  end if;

  return new;
end;
$$;

-- Fires before assets_prepare (triggers run in name order), so is_assigned
-- sees the filled-in holder name.
create trigger assets_link_employee
  before insert or update on public.assets
  for each row execute function public.link_asset_employee();

-- Licences: prefer the person the licensed PC is with, when the names agree.
create or replace function public.link_licence_employee()
returns trigger
language plpgsql
security definer -- may add a person to the directory
set search_path = ''
as $$
begin
  new.holder_name := nullif(trim(new.holder_name), '');

  if tg_op = 'UPDATE'
     and new.employee_id is not distinct from old.employee_id
     and new.holder_name is distinct from old.holder_name then
    new.employee_id := null;
  end if;

  if new.employee_id is null and new.holder_name is not null then
    new.employee_id := (
      select e.id
      from public.assets a
      join public.employees e on e.id = a.employee_id
      where a.id = new.asset_id
        and extensions.similarity(public.normalize_person_name(e.full_name),
                                  public.normalize_person_name(new.holder_name)) >= 0.3
    );
    if new.employee_id is null then
      new.employee_id := public.find_or_create_employee(new.holder_name, null);
    end if;
  elsif new.employee_id is not null and new.holder_name is null then
    new.holder_name := (select e.full_name from public.employees e where e.id = new.employee_id);
  end if;

  return new;
end;
$$;

create trigger software_licenses_link_employee
  before insert or update on public.software_licenses
  for each row execute function public.link_licence_employee();

-- Holder history now records the employee as well.
create or replace function public.track_asset_holder()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE'
     and new.holder_name is not distinct from old.holder_name
     and new.holder_employee_code is not distinct from old.holder_employee_code
     and new.employee_id is not distinct from old.employee_id
     and new.assigned_to is not distinct from old.assigned_to
     and new.location is not distinct from old.location then
    return new;
  end if;

  if tg_op = 'UPDATE' then
    update public.asset_assignments
    set is_current = false, ended_on = current_date
    where asset_id = new.id and is_current;
  end if;

  if new.holder_name is not null or new.assigned_to is not null or new.location is not null then
    insert into public.asset_assignments
      (asset_id, holder_name, employee_code, employee_id, profile_id, location, started_on, created_by)
    values
      (new.id,
       coalesce(new.holder_name, (select p.name from public.profiles p where p.id = new.assigned_to)),
       new.holder_employee_code, new.employee_id, new.assigned_to, new.location, current_date, auth.uid());
  end if;

  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- RLS
--   staff (admins, engineers) -> the whole directory; add and edit people
--   everyone                  -> their own employee record
--   admins                    -> delete
-- ---------------------------------------------------------------------------
alter table public.employees enable row level security;

create policy "Staff see the directory; people see themselves"
  on public.employees for select
  to authenticated
  using (public.is_staff() or profile_id = auth.uid());

create policy "Staff add employees"
  on public.employees for insert
  to authenticated
  with check (public.is_staff());

create policy "Staff update employees"
  on public.employees for update
  to authenticated
  using (public.is_staff())
  with check (public.is_staff());

create policy "Admins delete employees"
  on public.employees for delete
  to authenticated
  using (public.is_admin());

-- A signed-in user also sees devices issued to their employee record.
drop policy "Assets visible to admins, department engineers and assignee" on public.assets;

create policy "Assets visible to admins, department engineers and holder"
  on public.assets for select
  to authenticated
  using (
    public.is_admin()
    or (public.current_user_role() = 'engineer' and department = public.current_user_department())
    or (public.is_active_user() and assigned_to = auth.uid())
    or (
      public.is_active_user()
      and employee_id is not null
      and employee_id in (select e.id from public.employees e where e.profile_id = auth.uid())
    )
  );

-- ---------------------------------------------------------------------------
-- Clean-up helpers
-- ---------------------------------------------------------------------------

-- Possible duplicates for IT to check: one code on several rows, and
-- look-alike names where the codes do not rule it out.
create view public.employee_review
with (security_invoker = true)
as
select
  'Same employee code'::text as reason,
  a.id as employee_id, a.full_name, a.employee_code,
  b.id as other_employee_id, b.full_name as other_full_name, b.employee_code as other_employee_code,
  round(extensions.similarity(public.normalize_person_name(a.full_name),
                              public.normalize_person_name(b.full_name))::numeric, 2) as name_similarity
from public.employees a
join public.employees b
  on upper(a.employee_code) = upper(b.employee_code) and a.id < b.id
union all
select
  'Similar names',
  a.id, a.full_name, a.employee_code,
  b.id, b.full_name, b.employee_code,
  round(extensions.similarity(public.normalize_person_name(a.full_name),
                              public.normalize_person_name(b.full_name))::numeric, 2)
from public.employees a
join public.employees b
  on a.id < b.id
 and not a.is_shared and not b.is_shared
 and (a.employee_code is null or b.employee_code is null)
 and extensions.similarity(public.normalize_person_name(a.full_name),
                           public.normalize_person_name(b.full_name)) >= 0.5;

-- Combines two employee rows that are the same person: devices, history and
-- licences move to p_keep, spellings are kept, and p_remove is deleted.
create or replace function public.merge_employees(p_keep uuid, p_remove uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  r public.employees;
begin
  -- Admins only (the SQL editor, with no signed-in user, may run it too).
  if auth.uid() is not null and not public.is_admin() then
    raise exception 'Only admins can merge employees' using errcode = '42501';
  end if;
  if p_keep = p_remove then
    raise exception 'Choose two different employees';
  end if;

  select * into r from public.employees where id = p_remove;
  if not found or not exists (select 1 from public.employees where id = p_keep) then
    raise exception 'Employee not found';
  end if;

  update public.assets set employee_id = p_keep where employee_id = p_remove;
  update public.asset_assignments set employee_id = p_keep where employee_id = p_remove;
  update public.software_licenses set employee_id = p_keep where employee_id = p_remove;

  -- Free the login link before it moves (profile_id is unique).
  update public.employees set profile_id = null where id = p_remove;

  update public.employees e
  set other_names = (
        select coalesce(array_agg(distinct n order by n), '{}')
        from unnest(e.other_names || r.other_names || array[r.full_name]) n
        where public.normalize_person_name(n) <> public.normalize_person_name(e.full_name)
      ),
      employee_code = coalesce(e.employee_code, r.employee_code),
      designation   = coalesce(e.designation, r.designation),
      location      = coalesce(e.location, r.location),
      profile_id    = coalesce(e.profile_id, r.profile_id),
      notes         = nullif(concat_ws(' | ', e.notes, r.notes), '')
  where e.id = p_keep;

  delete from public.employees where id = p_remove;
end;
$$;

revoke execute on function public.merge_employees(uuid, uuid) from public, anon;
grant execute on function public.merge_employees(uuid, uuid) to authenticated;
