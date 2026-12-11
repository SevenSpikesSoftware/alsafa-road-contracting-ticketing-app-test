-- =============================================================================
-- Requisitions (replaces app/(models)/Requisition.ts)
-- Access rules mirror app/api/requisitions/route.ts and [id]/route.ts
--
-- Embedded arrays become child tables:
--   items[]       -> requisition_items
--   approvals[]   -> requisition_approvals
--   attachments[] -> requisition_attachments
--   history[]     -> requisition_history (written by trigger)
-- =============================================================================

create sequence public.requisition_number_seq;

create table public.requisitions (
  id                     uuid primary key default gen_random_uuid(),
  requisition_number     text not null unique,
  lpo_number             text,

  category               public.procurement_category not null,
  sub_category           public.requisition_sub_category,

  total_amount           numeric(16, 2) not null default 0, -- kept in step with items by trigger
  currency               public.currency_code not null default 'AED',
  budget_code            text,
  cost_center            text,
  maintenance_cost       numeric(16, 2) not null default 0,

  requested_by           uuid not null default auth.uid() references public.profiles (id) on delete restrict,
  staff_name             text,
  email_id               text,
  department             public.department not null,

  office                 public.office_location not null,
  delivery_location      text,

  status                 public.requisition_status not null default 'DRAFT',
  priority               public.requisition_priority not null default 'NORMAL',

  comments               text,
  justification          text,
  internal_notes         text,

  requested_date         timestamptz not null default now(),
  required_date          date,
  approved_date          timestamptz,
  completed_date         timestamptz,

  supplier_id            uuid references public.suppliers (id) on delete set null,
  purchase_order_number  text,
  invoice_number         text,
  delivery_date          date,

  active                 boolean not null default true,
  created_at             timestamptz not null default now(),
  updated_at             timestamptz not null default now(),

  constraint requisitions_total_positive check (total_amount >= 0),
  constraint requisitions_maintenance_cost_positive check (maintenance_cost >= 0)
);

create index requisitions_lpo_number_idx on public.requisitions (lpo_number) where lpo_number is not null;
create index requisitions_status_department_idx on public.requisitions (status, department);
create index requisitions_requested_by_created_idx on public.requisitions (requested_by, created_at desc);
create index requisitions_category_idx on public.requisitions (category, sub_category);
create index requisitions_office_status_idx on public.requisitions (office, status);
create index requisitions_supplier_idx on public.requisitions (supplier_id);

-- ---------------------------------------------------------------------------
-- Child tables
-- ---------------------------------------------------------------------------
create table public.requisition_items (
  id              uuid primary key default gen_random_uuid(),
  requisition_id  uuid not null references public.requisitions (id) on delete cascade,
  line_no         integer not null default 1,
  description     text not null,
  quantity        integer not null,
  unit_price      numeric(14, 2) not null default 0,
  total_price     numeric(16, 2) generated always as (quantity * unit_price) stored,
  specifications  text,
  brand           text,
  model           text,
  part_number     text,
  created_at      timestamptz not null default now(),

  constraint requisition_items_quantity_positive check (quantity >= 1),
  constraint requisition_items_unit_price_positive check (unit_price >= 0)
);

create index requisition_items_requisition_idx on public.requisition_items (requisition_id, line_no);

create table public.requisition_approvals (
  id              uuid primary key default gen_random_uuid(),
  requisition_id  uuid not null references public.requisitions (id) on delete cascade,
  approved_by     uuid default auth.uid() references public.profiles (id) on delete set null,
  role            text,
  level           integer,
  action          public.approval_action not null,
  comments        text,
  approval_date   timestamptz not null default now()
);

create index requisition_approvals_requisition_idx on public.requisition_approvals (requisition_id, approval_date);

create table public.requisition_attachments (
  id              uuid primary key default gen_random_uuid(),
  requisition_id  uuid not null references public.requisitions (id) on delete cascade,
  filename        text not null,
  original_name   text,
  path            text not null, -- Supabase Storage object path
  mimetype        text,
  size            bigint,
  uploaded_by     uuid default auth.uid() references public.profiles (id) on delete set null,
  upload_date     timestamptz not null default now(),

  constraint requisition_attachments_size_positive check (size is null or size >= 0)
);

create index requisition_attachments_requisition_idx on public.requisition_attachments (requisition_id);

create table public.requisition_history (
  id              uuid primary key default gen_random_uuid(),
  requisition_id  uuid not null references public.requisitions (id) on delete cascade,
  action          text not null,
  performed_by    uuid references public.profiles (id) on delete set null,
  details         text,
  old_values      jsonb,
  new_values      jsonb,
  created_at      timestamptz not null default now()
);

create index requisition_history_requisition_idx on public.requisition_history (requisition_id, created_at);

-- ---------------------------------------------------------------------------
-- Triggers
-- ---------------------------------------------------------------------------

-- REQ-2026-000001
create or replace function public.set_requisition_number()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.requisition_number := public.next_document_number(
    'REQ', 'public.requisition_number_seq', new.created_at
  );
  return new;
end;
$$;

create trigger requisitions_set_number
  before insert on public.requisitions
  for each row
  when (new.requisition_number is null)
  execute function public.set_requisition_number();

-- On insert by a non-admin, take requester details from the caller's profile
-- (what POST /api/requisitions did) and allow only DRAFT or SUBMITTED.
create or replace function public.prepare_new_requisition()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_profile public.profiles;
begin
  if auth.uid() is not null and not public.is_admin() then
    select * into v_profile from public.profiles where id = auth.uid();

    new.requested_by := auth.uid();
    new.staff_name   := v_profile.name;
    new.email_id     := v_profile.email;
    new.department   := coalesce(v_profile.department, 'ADMINISTRATION');

    if not public.is_staff() and new.status not in ('DRAFT', 'SUBMITTED') then
      raise exception 'New requisitions must be DRAFT or SUBMITTED' using errcode = '42501';
    end if;
  elsif new.staff_name is null or new.email_id is null or new.department is null then
    select * into v_profile from public.profiles where id = new.requested_by;

    new.staff_name := coalesce(new.staff_name, v_profile.name);
    new.email_id   := coalesce(new.email_id, v_profile.email);
    new.department := coalesce(new.department, v_profile.department, 'ADMINISTRATION');
  end if;

  return new;
end;
$$;

create trigger requisitions_prepare_insert
  before insert on public.requisitions
  for each row execute function public.prepare_new_requisition();

-- Update rules from PUT/DELETE /api/requisitions/[id]:
--   admin                    -> anything
--   engineer (same dept)     -> anything except requester/number
--   requester, DRAFT         -> edit, and may move to SUBMITTED or CANCELLED
--   requester, not DRAFT     -> may only soft-delete (active = false)
create or replace function public.enforce_requisition_update_rules()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if auth.uid() is null or public.is_admin() then
    return new;
  end if;

  if new.requested_by is distinct from old.requested_by
  or new.requisition_number is distinct from old.requisition_number then
    raise exception 'Requester and requisition number cannot be changed'
      using errcode = '42501';
  end if;

  if public.current_user_role() = 'engineer'
     and old.department = public.current_user_department() then
    return new;
  end if;

  -- From here on the caller is the requester (RLS already ensures this).
  if new.department is distinct from old.department then
    raise exception 'Department cannot be changed' using errcode = '42501';
  end if;

  if old.status = 'DRAFT' then
    if new.status not in ('DRAFT', 'SUBMITTED', 'CANCELLED') then
      raise exception 'You can only submit or cancel your draft requisition'
        using errcode = '42501';
    end if;
    return new;
  end if;

  -- Non-draft: only a soft delete is allowed. Ignore the total_amount refresh
  -- coming from the items trigger.
  if (to_jsonb(new) - 'active' - 'updated_at' - 'total_amount')
     is distinct from
     (to_jsonb(old) - 'active' - 'updated_at' - 'total_amount')
     or (new.active and not old.active) then
    raise exception 'Can only edit draft requisitions' using errcode = '42501';
  end if;

  return new;
end;
$$;

create trigger requisitions_enforce_update_rules
  before update on public.requisitions
  for each row execute function public.enforce_requisition_update_rules();

create trigger requisitions_set_updated_at
  before update on public.requisitions
  for each row execute function public.set_updated_at();

-- Keep requisitions.total_amount = sum(items.total_price)
create or replace function public.refresh_requisition_total()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ids uuid[];
begin
  v_ids := array_remove(array[
    case when tg_op <> 'INSERT' then old.requisition_id end,
    case when tg_op <> 'DELETE' then new.requisition_id end
  ], null);

  update public.requisitions r
  set total_amount = coalesce((
    select sum(i.total_price) from public.requisition_items i where i.requisition_id = r.id
  ), 0)
  where r.id = any (v_ids);

  return null;
end;
$$;

create trigger requisition_items_refresh_total
  after insert or update or delete on public.requisition_items
  for each row execute function public.refresh_requisition_total();

-- Audit log: record creation and every status / active change.
create or replace function public.log_requisition_history()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.requisition_history
      (requisition_id, action, performed_by, details, new_values, created_at)
    values
      (new.id, 'CREATED', coalesce(auth.uid(), new.requested_by),
       'Requisition created', jsonb_build_object('status', new.status), new.created_at);
  elsif new.status is distinct from old.status then
    insert into public.requisition_history
      (requisition_id, action, performed_by, details, old_values, new_values)
    values
      (new.id, 'STATUS_CHANGED', auth.uid(),
       format('Status changed from %s to %s', old.status, new.status),
       jsonb_build_object('status', old.status),
       jsonb_build_object('status', new.status));
  elsif new.active is distinct from old.active then
    insert into public.requisition_history
      (requisition_id, action, performed_by, details, old_values, new_values)
    values
      (new.id, case when new.active then 'RESTORED' else 'DELETED' end, auth.uid(),
       null,
       jsonb_build_object('active', old.active),
       jsonb_build_object('active', new.active));
  end if;
  return null;
end;
$$;

create trigger requisitions_log_history
  after insert or update of status, active on public.requisitions
  for each row execute function public.log_requisition_history();

-- ---------------------------------------------------------------------------
-- Permission helpers for child tables
-- ---------------------------------------------------------------------------
create or replace function public.can_view_requisition(p_requisition_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.requisitions r
    where r.id = p_requisition_id
      and (
        public.is_admin()
        or (public.current_user_role() = 'engineer' and r.department = public.current_user_department())
        or (public.is_active_user() and r.requested_by = auth.uid())
      )
  );
$$;

-- Line items may be edited by admins, same-department engineers, or the
-- requester while the requisition is still a DRAFT.
create or replace function public.can_edit_requisition_items(p_requisition_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.requisitions r
    where r.id = p_requisition_id
      and (
        public.is_admin()
        or (public.current_user_role() = 'engineer' and r.department = public.current_user_department())
        or (public.is_active_user() and r.requested_by = auth.uid() and r.status = 'DRAFT')
      )
  );
$$;

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
alter table public.requisitions enable row level security;
alter table public.requisition_items enable row level security;
alter table public.requisition_approvals enable row level security;
alter table public.requisition_attachments enable row level security;
alter table public.requisition_history enable row level security;

-- requisitions
create policy "Requisitions visible to admins, dept engineers and requester"
  on public.requisitions for select
  to authenticated
  using (
    public.is_admin()
    or (public.current_user_role() = 'engineer' and department = public.current_user_department())
    or (public.is_active_user() and requested_by = auth.uid())
  );

create policy "Active users can create requisitions"
  on public.requisitions for insert
  to authenticated
  with check (public.is_active_user());

create policy "Requisitions editable by admins, dept engineers and requester"
  on public.requisitions for update
  to authenticated
  using (
    public.is_admin()
    or (public.current_user_role() = 'engineer' and department = public.current_user_department())
    or (public.is_active_user() and requested_by = auth.uid())
  )
  with check (
    public.is_admin()
    or (public.current_user_role() = 'engineer' and department = public.current_user_department())
    or (public.is_active_user() and requested_by = auth.uid())
  );

-- The app soft-deletes (active = false); hard deletes are admin-only.
create policy "Admins can hard-delete requisitions"
  on public.requisitions for delete
  to authenticated
  using (public.is_admin());

-- requisition_items
create policy "Items visible with their requisition"
  on public.requisition_items for select
  to authenticated
  using (public.can_view_requisition(requisition_id));

create policy "Items insertable by requisition editors"
  on public.requisition_items for insert
  to authenticated
  with check (public.can_edit_requisition_items(requisition_id));

create policy "Items updatable by requisition editors"
  on public.requisition_items for update
  to authenticated
  using (public.can_edit_requisition_items(requisition_id))
  with check (public.can_edit_requisition_items(requisition_id));

create policy "Items deletable by requisition editors"
  on public.requisition_items for delete
  to authenticated
  using (public.can_edit_requisition_items(requisition_id));

-- requisition_approvals: staff record approvals as themselves; immutable after.
create policy "Approvals visible with their requisition"
  on public.requisition_approvals for select
  to authenticated
  using (public.can_view_requisition(requisition_id));

create policy "Staff record approvals as themselves"
  on public.requisition_approvals for insert
  to authenticated
  with check (
    public.is_staff()
    and approved_by = auth.uid()
    and public.can_view_requisition(requisition_id)
  );

create policy "Admins manage approvals"
  on public.requisition_approvals for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- requisition_attachments
create policy "Attachments visible with their requisition"
  on public.requisition_attachments for select
  to authenticated
  using (public.can_view_requisition(requisition_id));

create policy "Users attach files to requisitions they can see"
  on public.requisition_attachments for insert
  to authenticated
  with check (uploaded_by = auth.uid() and public.can_view_requisition(requisition_id));

create policy "Uploaders and admins delete attachments"
  on public.requisition_attachments for delete
  to authenticated
  using (public.is_admin() or uploaded_by = auth.uid());

-- requisition_history: read-only for clients (written by trigger)
create policy "History visible with its requisition"
  on public.requisition_history for select
  to authenticated
  using (public.can_view_requisition(requisition_id));
