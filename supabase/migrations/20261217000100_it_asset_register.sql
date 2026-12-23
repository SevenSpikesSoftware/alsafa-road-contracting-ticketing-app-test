-- =============================================================================
-- IT asset register and software licences
-- Shapes the database to the IT department's master lists:
--   "IT ASSET LIST MASTER.xlsx"  (laptops, desktops, monitors, phones and
--                                 tablets, printers, solar cameras, GPUs and
--                                 surge protectors, other devices, IT tools)
--   "SOFTWARE LIST MASTER.xlsx"  (Office / Adobe / antivirus licences)
--
-- 1. assets gains the register's columns: the company tag (SRC/IT/L/001),
--    the person holding the device (most are staff without an app account),
--    hardware specs, IMEI, IP, SIM, leased or owned, and where it came from.
--    Price, requisition, LPO and site become optional: most register rows
--    have none of them.
-- 2. asset_assignments keeps who has held each device. The register lists a
--    reassigned device again further down; those rows become its history.
-- 3. software_licenses holds the software register, linked to assets.
-- 4. spreadsheet_import_rows keeps every imported row word for word, so
--    nothing in the workbooks is lost when it is tidied into the tables above.
-- =============================================================================

create type public.asset_ownership as enum ('OWNED', 'LEASED');

-- ---------------------------------------------------------------------------
-- 1. assets: register columns
-- ---------------------------------------------------------------------------
alter table public.assets
  add column asset_tag            text,             -- company tag, e.g. SRC/IT/L/001
  add column secondary_asset_tag  text,             -- a second tag, e.g. Jordan's SSRC-JO-IT-AM-004
  add column holder_name          text,             -- who has it, as written in the register
  add column holder_employee_code text,             -- e.g. SS14, 1504
  add column processor            text,             -- e.g. I7, U7, XEON
  add column storage              text,             -- e.g. 512GB, 1TB
  add column memory               text,             -- RAM, e.g. 16GB
  add column imei                 text,
  add column ip_address           inet,             -- network printers
  add column sim_number           text,             -- solar CCTV cameras
  add column ownership            public.asset_ownership not null default 'OWNED',
  add column supplied_via         text;             -- e.g. Etisalat, Petty cash

alter table public.assets
  alter column requisition_no drop not null,
  alter column lpo            drop not null,
  alter column asset_price    drop not null,
  alter column location       drop not null;

alter table public.assets
  add constraint assets_imei_format check (imei is null or imei ~ '^[0-9]{14,16}$');

-- Tags are not unique: the register has a few devices that share one (see
-- asset_tag_conflicts). Lookups go through the normalised form, so
-- SRC/IT/M/45 and src/it/m/045 find the same device.
create or replace function public.normalize_asset_tag(p_tag text)
returns text
language sql
immutable
set search_path = ''
as $$
  select nullif(
    regexp_replace(                        -- drop leading zeros in each number
      upper(regexp_replace(coalesce(p_tag, ''), '\s+', '', 'g')),
      '(^|/)0+([0-9])', '\1\2', 'g'
    ),
    ''
  );
$$;

create index assets_asset_tag_idx on public.assets (public.normalize_asset_tag(asset_tag));
create index assets_holder_name_idx on public.assets (holder_name) where holder_name is not null;
create index assets_imei_idx on public.assets (imei) where imei is not null;

comment on column public.assets.asset_tag is 'Company asset tag from the IT register, e.g. SRC/IT/L/001. asset_number is the system number.';
comment on column public.assets.holder_name is 'Who has the device, as written in the register. assigned_to is set only when that person has an app account.';

-- A device is "assigned" when it has a holder, with or without an app account.
create or replace function public.prepare_asset()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.current_value := coalesce(new.current_value, new.asset_price);
    new.last_updated_by := coalesce(new.last_updated_by, auth.uid(), new.created_by);
  else
    new.last_updated_by := coalesce(auth.uid(), new.last_updated_by);
  end if;

  new.holder_name := nullif(trim(new.holder_name), '');
  new.is_assigned := new.assigned_to is not null or new.holder_name is not null;

  if new.assigned_to is null then
    new.assigned_by := null;
    if new.holder_name is null then
      new.assigned_date := null;
    end if;
  end if;

  if tg_op = 'INSERT' then
    -- Imported holders keep a blank date: the register does not say when.
    if new.assigned_to is not null then
      new.assigned_date := coalesce(new.assigned_date, now());
      new.assigned_by := coalesce(new.assigned_by, auth.uid());
    end if;
  elsif new.assigned_to is distinct from old.assigned_to
     or new.holder_name is distinct from old.holder_name then
    -- Reassigned: stamp date/assigner unless the caller supplied new ones.
    if new.is_assigned and new.assigned_date is not distinct from old.assigned_date then
      new.assigned_date := now();
    end if;
    if new.assigned_to is not null and new.assigned_by is not distinct from old.assigned_by then
      new.assigned_by := auth.uid();
    end if;
  end if;

  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- 2. asset_assignments: who has held each device
-- ---------------------------------------------------------------------------
create table public.asset_assignments (
  id             uuid primary key default gen_random_uuid(),
  asset_id       uuid not null references public.assets (id) on delete cascade,
  holder_name    text,                       -- null while the device is spare / in stock
  employee_code  text,
  profile_id     uuid references public.profiles (id) on delete set null,
  location       text,
  notes          text,
  started_on     date,
  ended_on       date,
  is_current     boolean not null default true,
  source_row_id  uuid,                       -- the register row it came from, if imported
  created_by     uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at     timestamptz not null default now(),

  constraint asset_assignments_dates check (ended_on is null or started_on is null or ended_on >= started_on),
  constraint asset_assignments_current_open check (not is_current or ended_on is null)
);

create unique index asset_assignments_one_current_idx on public.asset_assignments (asset_id) where is_current;
create index asset_assignments_asset_idx on public.asset_assignments (asset_id, created_at);
create index asset_assignments_holder_idx on public.asset_assignments (holder_name) where holder_name is not null;
create index asset_assignments_profile_idx on public.asset_assignments (profile_id) where profile_id is not null;

-- Keeps the history in step when the app sets or changes a device's holder.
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
      (asset_id, holder_name, employee_code, profile_id, location, started_on, created_by)
    values
      (new.id,
       coalesce(new.holder_name, (select p.name from public.profiles p where p.id = new.assigned_to)),
       new.holder_employee_code, new.assigned_to, new.location, current_date, auth.uid());
  end if;

  return new;
end;
$$;

create trigger assets_track_holder
  after insert or update on public.assets
  for each row execute function public.track_asset_holder();

alter table public.asset_assignments enable row level security;

-- Visible to whoever can see the asset (the assets policies apply inside).
create policy "Assignments visible with their asset"
  on public.asset_assignments for select
  to authenticated
  using (exists (select 1 from public.assets a where a.id = asset_id));

create policy "Staff record assignments"
  on public.asset_assignments for insert
  to authenticated
  with check (
    public.is_staff()
    and exists (select 1 from public.assets a where a.id = asset_id)
  );

create policy "Staff update assignments"
  on public.asset_assignments for update
  to authenticated
  using (public.is_staff() and exists (select 1 from public.assets a where a.id = asset_id))
  with check (public.is_staff() and exists (select 1 from public.assets a where a.id = asset_id));

create policy "Admins delete assignments"
  on public.asset_assignments for delete
  to authenticated
  using (public.is_admin());

-- ---------------------------------------------------------------------------
-- 3. software_licenses
-- No password columns: the register's password columns are empty, and
-- passwords belong in a password manager rather than this table.
-- ---------------------------------------------------------------------------
create table public.software_licenses (
  id                  uuid primary key default gen_random_uuid(),
  register_number     integer,                 -- the register's SL NO
  issued_on           date,
  holder_name         text,
  holder_designation  text,
  profile_id          uuid references public.profiles (id) on delete set null,
  software_name       text,                    -- e.g. Microsoft Office Home & Business 2024
  vendor              text,                    -- e.g. Microsoft, Adobe
  product_key         text,
  license_account     text,                    -- the account the licence is tied to, e.g. licence.account@example.com
  sign_in_name        text,                    -- the user name set up on the device
  asset_tag           text,                    -- the register's SYS ASSET NUMBER
  asset_id            uuid references public.assets (id) on delete set null,
  requisition_no      text,
  lpo                 text,
  notes               text,
  active              boolean not null default true,
  created_by          uuid default auth.uid() references public.profiles (id) on delete set null,
  last_updated_by     uuid references public.profiles (id) on delete set null,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

-- Not unique: a key moves with the device when it is reassigned.
create index software_licenses_key_idx on public.software_licenses (product_key) where product_key is not null;
create index software_licenses_asset_idx on public.software_licenses (asset_id) where asset_id is not null;
create index software_licenses_asset_tag_idx on public.software_licenses (public.normalize_asset_tag(asset_tag));
create index software_licenses_software_idx on public.software_licenses (software_name);
create index software_licenses_holder_idx on public.software_licenses (holder_name);

create or replace function public.prepare_software_license()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' then
    new.last_updated_by := coalesce(auth.uid(), new.last_updated_by);
  else
    new.last_updated_by := coalesce(new.last_updated_by, auth.uid(), new.created_by);
  end if;

  -- Link to the device by tag when the caller gave only the tag and it is unambiguous.
  if new.asset_id is null and new.asset_tag is not null then
    new.asset_id := (
      select (array_agg(a.id))[1]
      from public.assets a
      where public.normalize_asset_tag(a.asset_tag) = public.normalize_asset_tag(new.asset_tag)
        and a.sub_category in ('Laptop', 'Desktop')
      having count(*) = 1
    );
  end if;

  return new;
end;
$$;

create trigger software_licenses_prepare
  before insert or update on public.software_licenses
  for each row execute function public.prepare_software_license();

create trigger software_licenses_set_updated_at
  before update on public.software_licenses
  for each row execute function public.set_updated_at();

alter table public.software_licenses enable row level security;

-- Product keys are sensitive: admins and IT engineers only.
create policy "Licences visible to admins and IT engineers"
  on public.software_licenses for select
  to authenticated
  using (
    public.is_admin()
    or (public.current_user_role() = 'engineer' and public.current_user_department() = 'IT')
  );

create policy "Admins and IT engineers create licences"
  on public.software_licenses for insert
  to authenticated
  with check (
    public.is_admin()
    or (public.current_user_role() = 'engineer' and public.current_user_department() = 'IT')
  );

create policy "Admins and IT engineers update licences"
  on public.software_licenses for update
  to authenticated
  using (
    public.is_admin()
    or (public.current_user_role() = 'engineer' and public.current_user_department() = 'IT')
  )
  with check (
    public.is_admin()
    or (public.current_user_role() = 'engineer' and public.current_user_department() = 'IT')
  );

create policy "Admins delete licences"
  on public.software_licenses for delete
  to authenticated
  using (public.is_admin());

-- ---------------------------------------------------------------------------
-- 4. spreadsheet_import_rows: every imported row, word for word
-- ---------------------------------------------------------------------------
create table public.spreadsheet_import_rows (
  id                   uuid primary key default gen_random_uuid(),
  source_file          text not null,
  sheet_name           text not null,
  row_number           integer not null,        -- the row in the sheet
  data                 jsonb not null,          -- column heading -> cell value
  asset_id             uuid references public.assets (id) on delete set null,
  software_license_id  uuid references public.software_licenses (id) on delete set null,
  imported_at          timestamptz not null default now(),

  constraint spreadsheet_import_rows_unique unique (source_file, sheet_name, row_number)
);

create index spreadsheet_import_rows_asset_idx on public.spreadsheet_import_rows (asset_id) where asset_id is not null;
create index spreadsheet_import_rows_licence_idx on public.spreadsheet_import_rows (software_license_id) where software_license_id is not null;

alter table public.asset_assignments
  add constraint asset_assignments_source_row_fkey
  foreign key (source_row_id) references public.spreadsheet_import_rows (id) on delete set null;

alter table public.spreadsheet_import_rows enable row level security;

-- Holds licence keys too, so admins only. Imports run as the database owner.
create policy "Admins read import rows"
  on public.spreadsheet_import_rows for select
  to authenticated
  using (public.is_admin());

-- ---------------------------------------------------------------------------
-- Tags used by more than one device, for IT to re-label.
-- security_invoker: callers see only the assets they may see.
-- ---------------------------------------------------------------------------
create view public.asset_tag_conflicts
with (security_invoker = true)
as
select
  public.normalize_asset_tag(a.asset_tag) as asset_tag,
  count(*) as devices,
  array_agg(a.id order by a.created_at, a.id) as asset_ids,
  string_agg(concat_ws(' ', a.sub_category, a.asset_model, '(' || a.serial_number || ')'), ' / '
             order by a.created_at, a.id) as described_as
from public.assets a
where a.asset_tag is not null
  and a.active
group by public.normalize_asset_tag(a.asset_tag)
having count(*) > 1;
