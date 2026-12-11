-- =============================================================================
-- App support: things the Next.js app needs on top of the base schema.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Sub categories offered by app/(component)/RequisitionForm.tsx that the
-- original enum did not include.
-- ---------------------------------------------------------------------------
alter type public.requisition_sub_category add value if not exists 'SERVERS';
alter type public.requisition_sub_category add value if not exists 'ADAPTERS';
alter type public.requisition_sub_category add value if not exists 'LICENSES';
alter type public.requisition_sub_category add value if not exists 'APPLICATIONS';
alter type public.requisition_sub_category add value if not exists 'OPERATING_SYSTEMS';
alter type public.requisition_sub_category add value if not exists 'MACHINERY';
alter type public.requisition_sub_category add value if not exists 'VEHICLES';
alter type public.requisition_sub_category add value if not exists 'OFFICE_SUPPLIES';
alter type public.requisition_sub_category add value if not exists 'STATIONERY';

-- ---------------------------------------------------------------------------
-- Insert line items for a requisition from a JSON array:
--   [{ "description": "...", "quantity": 1, "unit_price": 10, ... }, ...]
-- SECURITY INVOKER, so RLS on requisition_items still applies.
-- ---------------------------------------------------------------------------
create or replace function public.insert_requisition_items(
  p_requisition_id uuid,
  p_items jsonb
)
returns void
language sql
security invoker
set search_path = ''
as $$
  insert into public.requisition_items
    (requisition_id, line_no, description, quantity, unit_price,
     specifications, brand, model, part_number)
  select
    p_requisition_id,
    x.ord,
    x.item ->> 'description',
    coalesce((x.item ->> 'quantity')::integer, 1),
    coalesce((x.item ->> 'unit_price')::numeric, 0),
    nullif(x.item ->> 'specifications', ''),
    nullif(x.item ->> 'brand', ''),
    nullif(x.item ->> 'model', ''),
    nullif(x.item ->> 'part_number', '')
  from jsonb_array_elements(coalesce(p_items, '[]'::jsonb)) with ordinality as x (item, ord);
$$;

-- ---------------------------------------------------------------------------
-- Create a requisition and its items in one transaction.
-- p_requisition uses the requisitions column names (snake_case).
-- Requester, staff name, email and department are set by the
-- prepare_new_requisition trigger.
--
-- The row is inserted as DRAFT first because requesters may only add items
-- to a draft; it then moves to the requested status (e.g. SUBMITTED), which
-- the update rules check and the history trigger records.
-- ---------------------------------------------------------------------------
create or replace function public.create_requisition(
  p_requisition jsonb,
  p_items jsonb default '[]'::jsonb
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_id uuid;
  v_status public.requisition_status :=
    coalesce((p_requisition ->> 'status')::public.requisition_status, 'DRAFT');
begin
  insert into public.requisitions (
    category, sub_category, office, delivery_location, priority, status,
    justification, comments, internal_notes, required_date, currency,
    budget_code, cost_center, maintenance_cost, department, supplier_id
  )
  select
    r.category,
    r.sub_category,
    r.office,
    r.delivery_location,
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
-- Replace all items of a requisition in one transaction.
-- ---------------------------------------------------------------------------
create or replace function public.replace_requisition_items(
  p_requisition_id uuid,
  p_items jsonb
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if not public.can_edit_requisition_items(p_requisition_id) then
    raise exception 'You cannot change the items on this requisition'
      using errcode = '42501';
  end if;

  delete from public.requisition_items where requisition_id = p_requisition_id;
  perform public.insert_requisition_items(p_requisition_id, p_items);
end;
$$;

-- Signed-in users only.
revoke execute on function public.insert_requisition_items(uuid, jsonb) from public, anon;
grant execute on function public.insert_requisition_items(uuid, jsonb) to authenticated;
revoke execute on function public.create_requisition(jsonb, jsonb) from public, anon;
grant execute on function public.create_requisition(jsonb, jsonb) to authenticated;
revoke execute on function public.replace_requisition_items(uuid, jsonb) from public, anon;
grant execute on function public.replace_requisition_items(uuid, jsonb) to authenticated;
