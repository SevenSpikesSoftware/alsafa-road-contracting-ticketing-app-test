-- =============================================================================
-- Every site column now points at public.locations instead of holding text.
--
--   tickets.location            -> tickets.location_id (required)
--   assets.location             -> assets.location_id
--   employees.location          -> employees.location_id
--   asset_assignments.location  -> asset_assignments.location_id
--   requisitions.office         -> requisitions.office_location_id (required)
--   requisitions.delivery_location -> requisitions.delivery_location_id
--   purchase_orders.delivery_office -> purchase_orders.delivery_location_id
--
-- Existing text is matched to a location by name, ignoring case, spaces and
-- punctuation ("headoffice" finds "Head Office"). Text that matches nothing
-- becomes a hidden location (active = false), so no record loses its site;
-- admins can rename or merge those later. The office_location enum goes.
--
-- spreadsheet_import_rows keeps its raw text: it is the untouched import.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Name -> location id, adding a hidden location when nothing matches.
-- Used by this migration and seed.sql only.
-- ---------------------------------------------------------------------------
create or replace function public.location_id_for(p_name text, p_country text default 'UAE')
returns uuid
language plpgsql
set search_path = ''
as $$
declare
  v_name text := nullif(btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g')), '');
  v_key  text;
  v_id   uuid;
begin
  if v_name is null then
    return null;
  end if;
  v_key := regexp_replace(lower(v_name), '[^a-z0-9]', '', 'g');

  select l.id into v_id
  from public.locations l
  where regexp_replace(lower(l.name), '[^a-z0-9]', '', 'g') = v_key
  order by l.active desc, l.created_at
  limit 1;
  if v_id is not null then
    return v_id;
  end if;

  insert into public.locations (name, country, active)
  values (v_name, coalesce(nullif(btrim(p_country), ''), 'UAE'), false)
  on conflict do nothing
  returning id into v_id;

  if v_id is null then
    select l.id into v_id from public.locations l where lower(trim(l.name)) = lower(v_name);
  end if;
  return v_id;
end;
$$;

revoke execute on function public.location_id_for(text, text) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Things that read the old columns, dropped here and rebuilt below.
-- ---------------------------------------------------------------------------
drop view public.employee_directory;
drop function public.checkout_asset(uuid, uuid, text, text, text, date, text);
drop function public.checkin_asset(uuid, text, public.asset_status, date, text);

-- ---------------------------------------------------------------------------
-- New columns, filled from the old text. Triggers are paused while filling,
-- so no history rows, updated_at stamps or rule checks fire.
-- ---------------------------------------------------------------------------
alter table public.tickets            add column location_id uuid references public.locations (id);
alter table public.assets             add column location_id uuid references public.locations (id);
alter table public.employees          add column location_id uuid references public.locations (id);
alter table public.asset_assignments  add column location_id uuid references public.locations (id);
alter table public.requisitions       add column office_location_id uuid references public.locations (id),
                                      add column delivery_location_id uuid references public.locations (id);
alter table public.purchase_orders    add column delivery_location_id uuid references public.locations (id);

set session_replication_role = replica;

update public.tickets set location_id = public.location_id_for(location, country)
where nullif(trim(location), '') is not null;

update public.assets set location_id = public.location_id_for(location)
where nullif(trim(location), '') is not null;

update public.employees set location_id = public.location_id_for(location)
where nullif(trim(location), '') is not null;

update public.asset_assignments set location_id = public.location_id_for(location)
where nullif(trim(location), '') is not null;

-- MAIN_OFFICE -> "Main Office", WARSAN_3_SITE_OFFICE -> "Warsan 3 Site Office"
update public.requisitions
set office_location_id   = public.location_id_for(initcap(replace(office::text, '_', ' '))),
    delivery_location_id = public.location_id_for(delivery_location);

update public.purchase_orders set delivery_location_id = public.location_id_for(delivery_office)
where nullif(trim(delivery_office), '') is not null;

set session_replication_role = origin;

-- A ticket with no site could not be saved before, so every one has one now.
alter table public.tickets      alter column location_id set not null;
alter table public.requisitions alter column office_location_id set not null;

alter table public.tickets           drop column location;
alter table public.assets            drop column location;
alter table public.employees         drop column location;
alter table public.asset_assignments drop column location;
alter table public.requisitions      drop column office, drop column delivery_location;
alter table public.purchase_orders   drop column delivery_office;

drop type public.office_location;

create index tickets_location_idx            on public.tickets (location_id);
create index assets_department_location_idx  on public.assets (department, location_id);
create index assets_location_idx             on public.assets (location_id);
create index employees_location_idx          on public.employees (location_id);
create index asset_assignments_location_idx  on public.asset_assignments (location_id);
create index requisitions_office_location_idx   on public.requisitions (office_location_id);
create index requisitions_delivery_location_idx on public.requisitions (delivery_location_id);
create index purchase_orders_delivery_location_idx on public.purchase_orders (delivery_location_id);

-- ---------------------------------------------------------------------------
-- Asset history: a move to another site is a new history row.
-- ---------------------------------------------------------------------------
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
     and new.location_id is not distinct from old.location_id then
    return new;
  end if;

  if tg_op = 'UPDATE' then
    update public.asset_assignments
    set is_current = false, ended_on = current_date
    where asset_id = new.id and is_current;
  end if;

  if new.holder_name is not null or new.assigned_to is not null or new.location_id is not null then
    insert into public.asset_assignments
      (asset_id, holder_name, employee_code, employee_id, profile_id, location_id, started_on, created_by)
    values
      (new.id,
       coalesce(new.holder_name, (select p.name from public.profiles p where p.id = new.assigned_to)),
       new.holder_employee_code, new.employee_id, new.assigned_to, new.location_id, current_date, auth.uid());
  end if;

  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Hand out / take back, now with a location id.
-- ---------------------------------------------------------------------------
create function public.checkout_asset(
  p_asset_id      uuid,
  p_employee_id   uuid default null,
  p_holder_name   text default null,
  p_employee_code text default null,
  p_location_id   uuid default null,
  p_on            date default null,
  p_notes         text default null
)
returns void
language plpgsql
set search_path = ''
as $$
declare
  -- The database runs on UTC; staff in the UAE are up to a day ahead of it
  -- after midnight. Their "today" counts as the database's today, so the
  -- history triggers (which stamp current_date) never see a later date.
  v_on         date := least(coalesce(p_on, current_date), current_date);
  v_name       text := nullif(trim(p_holder_name), '');
  v_code       text := nullif(trim(p_employee_code), '');
  v_profile    uuid;
  v_asset      public.assets;
  v_prev       uuid;
  v_prev_start date;
begin
  if not public.is_staff() then
    raise exception 'Only admins and engineers can hand out assets' using errcode = '42501';
  end if;
  if p_employee_id is null and v_name is null then
    raise exception 'Choose who the asset is going to' using errcode = '22023';
  end if;
  if p_on > current_date + 1 then
    raise exception 'The hand-over date cannot be in the future' using errcode = '22023';
  end if;

  select * into v_asset from public.assets where id = p_asset_id and active;
  if not found then
    raise exception 'Asset not found, or you cannot change it' using errcode = '42501';
  end if;

  if p_employee_id is not null then
    if v_asset.employee_id is not distinct from p_employee_id then
      raise exception 'The asset is already with this person' using errcode = '22023';
    end if;
    select e.profile_id into v_profile from public.employees e where e.id = p_employee_id and e.active;
    if not found then
      raise exception 'That person is not in the directory, or has left' using errcode = '22023';
    end if;
  end if;

  select a.id, a.started_on into v_prev, v_prev_start
  from public.asset_assignments a
  where a.asset_id = p_asset_id and a.is_current;

  if v_prev_start is not null and v_on < v_prev_start then
    raise exception 'The asset last moved on %. Choose that day or later.', to_char(v_prev_start, 'DD Mon YYYY')
      using errcode = '22023';
  end if;

  -- link_asset_employee fills in the name and code from the directory when
  -- employee_id is set, or finds / adds the employee from a typed name.
  update public.assets
  set employee_id          = p_employee_id,
      holder_name          = case when p_employee_id is null then v_name end,
      holder_employee_code = case when p_employee_id is null then v_code end,
      assigned_to          = v_profile,
      assigned_date        = v_on::timestamptz,
      location_id          = coalesce(p_location_id, location_id)
  where id = p_asset_id;

  if not found then
    raise exception 'Asset not found, or you cannot change it' using errcode = '42501';
  end if;

  -- track_asset_holder closed the previous row today and opened a new one
  -- today; use the date the person gave instead.
  if v_prev is not null then
    update public.asset_assignments set ended_on = v_on where id = v_prev and not is_current;
  end if;

  update public.asset_assignments
  set started_on = v_on,
      notes = nullif(trim(p_notes), '')
  where asset_id = p_asset_id and is_current;
end;
$$;

create function public.checkin_asset(
  p_asset_id    uuid,
  p_location_id uuid default null,
  p_status      public.asset_status default null,
  p_on          date default null,
  p_notes       text default null
)
returns void
language plpgsql
set search_path = ''
as $$
declare
  v_on         date := least(coalesce(p_on, current_date), current_date);
  v_notes      text := nullif(trim(p_notes), '');
  v_asset      public.assets;
  v_prev       uuid;
  v_prev_start date;
begin
  if not public.is_staff() then
    raise exception 'Only admins and engineers can take assets back' using errcode = '42501';
  end if;
  if p_on > current_date + 1 then
    raise exception 'The return date cannot be in the future' using errcode = '22023';
  end if;

  select * into v_asset from public.assets where id = p_asset_id and active;
  if not found then
    raise exception 'Asset not found, or you cannot change it' using errcode = '42501';
  end if;
  if not v_asset.is_assigned then
    raise exception 'The asset is already in the store' using errcode = '22023';
  end if;

  select a.id, a.started_on into v_prev, v_prev_start
  from public.asset_assignments a
  where a.asset_id = p_asset_id and a.is_current;

  if v_prev_start is not null and v_on < v_prev_start then
    raise exception 'The asset was handed over on %. Choose that day or later.', to_char(v_prev_start, 'DD Mon YYYY')
      using errcode = '22023';
  end if;

  update public.assets
  set employee_id          = null,
      holder_name          = null,
      holder_employee_code = null,
      assigned_to          = null,
      location_id          = coalesce(p_location_id, location_id),
      asset_status         = coalesce(p_status, asset_status)
  where id = p_asset_id;

  if not found then
    raise exception 'Asset not found, or you cannot change it' using errcode = '42501';
  end if;

  if v_prev is not null then
    update public.asset_assignments set ended_on = v_on where id = v_prev and not is_current;
  end if;

  -- The "in store" row track_asset_holder opened, when the asset has a site.
  update public.asset_assignments
  set started_on = v_on, notes = v_notes
  where asset_id = p_asset_id and is_current;

  -- No site, so no store row: keep the notes on the hand-over being closed.
  if not found and v_notes is not null and v_prev is not null then
    update public.asset_assignments
    set notes = concat_ws(' | ', notes, 'Returned: ' || v_notes)
    where id = v_prev;
  end if;
end;
$$;

revoke execute on function public.checkout_asset(uuid, uuid, text, text, uuid, date, text) from public, anon;
revoke execute on function public.checkin_asset(uuid, uuid, public.asset_status, date, text) from public, anon;
grant execute on function public.checkout_asset(uuid, uuid, text, text, uuid, date, text) to authenticated;
grant execute on function public.checkin_asset(uuid, uuid, public.asset_status, date, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Staff directory: the site's name stays in `location`, for lists and search.
-- ---------------------------------------------------------------------------
create view public.employee_directory
with (security_invoker = true)
as
select
  e.id,
  e.employee_code,
  e.full_name,
  e.other_names,
  e.designation,
  e.location_id,
  l.name as location,
  e.is_shared,
  e.profile_id,
  e.active,
  e.notes,
  e.created_at,
  e.updated_at,
  p.name  as login_name,
  p.email as login_email,
  (select count(*) from public.assets a where a.employee_id = e.id and a.active) as asset_count,
  (select count(*) from public.software_licenses s where s.employee_id = e.id and s.active) as licence_count,
  lower(concat_ws(' ', e.full_name, e.employee_code, l.name, e.designation,
                  array_to_string(e.other_names, ' '))) as search_text
from public.employees e
left join public.profiles p on p.id = e.profile_id
left join public.locations l on l.id = e.location_id;

revoke all on public.employee_directory from anon;
grant select on public.employee_directory to authenticated;

-- ---------------------------------------------------------------------------
-- Merging two people keeps the first one's site, or the second's.
-- ---------------------------------------------------------------------------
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
      location_id   = coalesce(e.location_id, r.location_id),
      profile_id    = coalesce(e.profile_id, r.profile_id),
      notes         = nullif(concat_ws(' | ', e.notes, r.notes), '')
  where e.id = p_keep;

  delete from public.employees where id = p_remove;
end;
$$;

-- ---------------------------------------------------------------------------
-- Ticket edit rules: the site is one of the fields a user may change.
-- ---------------------------------------------------------------------------
create or replace function public.enforce_ticket_update_rules()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_role public.user_role := public.current_user_role();
begin
  if auth.uid() is null or v_role = 'admin' then
    return new;
  end if;

  if new.created_by is distinct from old.created_by then
    raise exception 'Ticket owner cannot be changed' using errcode = '42501';
  end if;

  if v_role = 'engineer' then
    if (new.title, new.description, new.category, new.priority,
        new.country, new.location_id, new.active)
       is distinct from
       (old.title, old.description, old.category, old.priority,
        old.country, old.location_id, old.active) then
      raise exception 'Engineers can only update status, progress, and assignment'
        using errcode = '42501';
    end if;
  else
    if (new.priority, new.progress, new.status, new.assigned_to, new.active)
       is distinct from
       (old.priority, old.progress, old.status, old.assigned_to, old.active) then
      raise exception 'You can only update title, description, category, country, and location'
        using errcode = '42501';
    end if;
  end if;

  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- New requisitions take location ids.
-- ---------------------------------------------------------------------------
create or replace function public.create_requisition(p_requisition jsonb, p_items jsonb default '[]'::jsonb)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
  v_id uuid;
  v_status public.requisition_status :=
    coalesce((p_requisition ->> 'status')::public.requisition_status, 'DRAFT');
begin
  insert into public.requisitions (
    category, sub_category, office_location_id, delivery_location_id, priority, status,
    justification, comments, internal_notes, required_date, currency,
    budget_code, cost_center, maintenance_cost, department, supplier_id
  )
  select
    r.category,
    r.sub_category,
    r.office_location_id,
    r.delivery_location_id,
    coalesce(r.priority, 'NORMAL'),
    'DRAFT',
    r.justification,
    r.comments,
    r.internal_notes,
    r.required_date,
    coalesce(r.currency, 'AED'),
    r.budget_code,
    r.cost_center,
    coalesce(r.maintenance_cost, 0),
    r.department,
    r.supplier_id
  from jsonb_populate_record(null::public.requisitions, p_requisition) as r
  returning id into v_id;

  perform public.insert_requisition_items(v_id, p_items);

  if v_status <> 'DRAFT' then
    update public.requisitions set status = v_status where id = v_id;
  end if;

  return v_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- Asset dashboard: sites by name from the locations table.
-- ---------------------------------------------------------------------------
create or replace function public.asset_overview()
returns jsonb
language sql
stable
set search_path = ''
as $$
  with a as (
    select
      x.*,
      l.name as site_name,
      public.depreciated_value(x) as book_value,
      x.asset_status not in ('DISPOSED', 'LOST', 'RETIRED') as in_service
    from public.assets x
    left join public.locations l on l.id = x.location_id
    where x.active
  ),
  grouped as (
    select
      jsonb_agg(jsonb_build_object('key', s.key, 'count', s.n, 'in_use', s.in_use, 'book_value', s.v)
                order by s.n desc, s.key) filter (where s.dim = 'category')   as by_category,
      jsonb_agg(jsonb_build_object('key', s.key, 'count', s.n, 'in_use', s.in_use, 'book_value', s.v)
                order by s.n desc, s.key) filter (where s.dim = 'status')     as by_status,
      jsonb_agg(jsonb_build_object('key', s.key, 'count', s.n, 'in_use', s.in_use, 'book_value', s.v)
                order by s.n desc, s.key) filter (where s.dim = 'department') as by_department
    from (
      select 'category' as dim, category::text as key, count(*) as n,
             count(*) filter (where is_assigned) as in_use,
             coalesce(sum(book_value) filter (where in_service), 0) as v
      from a group by category
      union all
      select 'status', asset_status::text, count(*), count(*) filter (where is_assigned),
             coalesce(sum(book_value) filter (where in_service), 0)
      from a group by asset_status
      union all
      select 'department', department::text, count(*), count(*) filter (where is_assigned),
             coalesce(sum(book_value) filter (where in_service), 0)
      from a group by department
    ) s
  ),
  types as (
    select coalesce(jsonb_agg(jsonb_build_object('key', t.key, 'count', t.n, 'in_use', t.in_use)
                              order by t.n desc, t.key), '[]') as by_type
    from (
      select coalesce(nullif(trim(sub_category), ''), 'Not recorded') as key,
             count(*) as n, count(*) filter (where is_assigned) as in_use
      from a group by 1
      order by 2 desc, 1
      limit 12
    ) t
  ),
  sites as (
    select coalesce(jsonb_agg(jsonb_build_object('key', t.key, 'count', t.n, 'in_use', t.in_use)
                              order by t.n desc, t.key), '[]') as by_site
    from (
      select coalesce(site_name, 'Not recorded') as key,
             count(*) as n, count(*) filter (where is_assigned) as in_use
      from a group by 1
      order by 2 desc, 1
      limit 15
    ) t
  ),
  warranty as (
    select coalesce(jsonb_agg(jsonb_build_object(
             'id', w.id, 'asset_number', w.asset_number, 'asset_tag', w.asset_tag,
             'brand', w.brand, 'asset_model', w.asset_model,
             'sub_category', w.sub_category, 'category', w.category,
             'holder_name', w.holder_name, 'location', w.site_name,
             'warranty_expiry', w.warranty_expiry)
           order by w.warranty_expiry, w.asset_number), '[]') as warranty_soon
    from (
      select * from a
      where in_service
        and warranty_expiry between current_date and current_date + 90
      order by warranty_expiry, asset_number
      limit 10
    ) w
  ),
  moves as (
    select coalesce(jsonb_agg(jsonb_build_object(
             'id', m.id, 'asset_id', m.asset_id, 'asset_number', m.asset_number,
             'asset_tag', m.asset_tag, 'brand', m.brand, 'asset_model', m.asset_model,
             'sub_category', m.sub_category, 'category', m.category,
             'holder_name', m.holder_name, 'employee_id', m.employee_id,
             'location', m.location, 'started_on', m.started_on, 'created_at', m.created_at)
           order by m.created_at desc), '[]') as recent_moves
    from (
      select h.id, h.asset_id, h.holder_name, h.employee_id, hl.name as location, h.started_on, h.created_at,
             a.asset_number, a.asset_tag, a.brand, a.asset_model, a.sub_category, a.category
      from public.asset_assignments h
      join a on a.id = h.asset_id
      left join public.locations hl on hl.id = h.location_id
      where h.source_row_id is null          -- made in the app, not imported
      order by h.created_at desc
      limit 8
    ) m
  )
  select jsonb_build_object(
    'generated_at', now(),
    'totals', (
      select jsonb_build_object(
        'assets',          count(*),
        'in_service',      count(*) filter (where in_service),
        'in_use',          count(*) filter (where is_assigned),
        'in_store',        count(*) filter (where not is_assigned and in_service),
        'priced',          count(*) filter (where asset_price is not null and in_service),
        'unpriced',        count(*) filter (where asset_price is null and in_service),
        'cost',            coalesce(sum(asset_price) filter (where in_service), 0),
        'book_value',      coalesce(sum(book_value) filter (where in_service), 0),
        'with_warranty',   count(*) filter (where warranty_expiry is not null and in_service),
        'warranty_expired',count(*) filter (where warranty_expiry < current_date and in_service),
        'warranty_30',     count(*) filter (where warranty_expiry between current_date and current_date + 30 and in_service),
        'warranty_90',     count(*) filter (where warranty_expiry between current_date and current_date + 90 and in_service),
        'needs_attention', count(*) filter (where asset_status in ('DAMAGED', 'UNDER_MAINTENANCE', 'LOST')),
        'no_site',         count(*) filter (where location_id is null and in_service)
      )
      from a
    ),
    'by_category',   coalesce((select by_category from grouped), '[]'),
    'by_status',     coalesce((select by_status from grouped), '[]'),
    'by_department', coalesce((select by_department from grouped), '[]'),
    'by_type',       (select by_type from types),
    'by_site',       (select by_site from sites),
    'warranty_soon', (select warranty_soon from warranty),
    'recent_moves',  (select recent_moves from moves)
  );
$$;
