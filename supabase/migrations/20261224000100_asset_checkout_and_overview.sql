-- =============================================================================
-- Asset check-out / check-in, the employee directory view and the asset
-- overview report.
--
-- 1. checkout_asset() and checkin_asset() hand a device to someone or take it
--    back to the store. They only change the holder columns on assets; the
--    existing triggers (link_asset_employee, prepare_asset, track_asset_holder)
--    then link the employee and write the holder history. Afterwards the
--    functions stamp the date the person gave and their notes on that history.
--    Both are SECURITY INVOKER, so the assets and asset_assignments RLS rules
--    decide who may do it.
-- 2. employee_directory: employees with what they hold, for the directory
--    pages. security_invoker, so counts only include rows the reader can see.
-- 3. asset_overview(): the numbers behind the asset dashboard, worked out in
--    the database (the API returns at most 1000 rows, the register is near
--    that already).
-- =============================================================================

-- ---------------------------------------------------------------------------
-- 1. Check-out / check-in
-- ---------------------------------------------------------------------------

-- Hands an asset to a person: an employee from the directory (p_employee_id),
-- or someone typed by name (p_holder_name, p_employee_code), whom the
-- directory then files. Also used to move an asset from one person to another.
create or replace function public.checkout_asset(
  p_asset_id      uuid,
  p_employee_id   uuid default null,
  p_holder_name   text default null,
  p_employee_code text default null,
  p_location      text default null,
  p_on            date default null,
  p_notes         text default null
)
returns void
language plpgsql
security invoker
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
      location             = coalesce(nullif(trim(p_location), ''), location)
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

-- Takes an asset back from whoever has it. It stays at p_location (or where
-- it was), optionally with a new condition, e.g. DAMAGED.
create or replace function public.checkin_asset(
  p_asset_id uuid,
  p_location text default null,
  p_status   public.asset_status default null,
  p_on       date default null,
  p_notes    text default null
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  -- The database runs on UTC; staff in the UAE are up to a day ahead of it
  -- after midnight. Their "today" counts as the database's today, so the
  -- history triggers (which stamp current_date) never see a later date.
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
      location             = coalesce(nullif(trim(p_location), ''), location),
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

revoke execute on function public.checkout_asset(uuid, uuid, text, text, text, date, text) from public, anon;
revoke execute on function public.checkin_asset(uuid, text, public.asset_status, date, text) from public, anon;
grant execute on function public.checkout_asset(uuid, uuid, text, text, text, date, text) to authenticated;
grant execute on function public.checkin_asset(uuid, text, public.asset_status, date, text) to authenticated;

-- ---------------------------------------------------------------------------
-- 2. Employee directory
-- ---------------------------------------------------------------------------
create or replace view public.employee_directory
with (security_invoker = true)
as
select
  e.id,
  e.employee_code,
  e.full_name,
  e.other_names,
  e.designation,
  e.location,
  e.is_shared,
  e.profile_id,
  e.active,
  e.notes,
  e.created_at,
  e.updated_at,
  p.name  as login_name,
  p.email as login_email,
  (select count(*) from public.assets a where a.employee_id = e.id and a.active) as asset_count,
  (select count(*) from public.software_licenses l where l.employee_id = e.id and l.active) as licence_count,
  -- One column to search: name, other spellings, code, site and job title.
  lower(concat_ws(' ', e.full_name, e.employee_code, e.location, e.designation,
                  array_to_string(e.other_names, ' '))) as search_text
from public.employees e
left join public.profiles p on p.id = e.profile_id;

grant select on public.employee_directory to authenticated;

-- ---------------------------------------------------------------------------
-- 3. Asset overview
-- Book value leaves out assets that are disposed, lost or retired: they are
-- no longer worth anything to the company.
-- ---------------------------------------------------------------------------
create or replace function public.asset_overview()
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  with a as (
    select
      x.*,
      public.depreciated_value(x) as book_value,
      x.asset_status not in ('DISPOSED', 'LOST', 'RETIRED') as in_service
    from public.assets x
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
      select coalesce(nullif(trim(location), ''), 'Not recorded') as key,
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
             'holder_name', w.holder_name, 'location', w.location,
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
      select h.id, h.asset_id, h.holder_name, h.employee_id, h.location, h.started_on, h.created_at,
             a.asset_number, a.asset_tag, a.brand, a.asset_model, a.sub_category, a.category
      from public.asset_assignments h
      join a on a.id = h.asset_id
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
        'no_site',         count(*) filter (where nullif(trim(location), '') is null and in_service)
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

revoke execute on function public.asset_overview() from public, anon;
grant execute on function public.asset_overview() to authenticated;
