-- =============================================================================
-- Purchase orders (replaces app/(models)/PurchaseOrder.ts)
--
--   items[]              -> purchase_order_items
--   deliveries[]         -> purchase_order_deliveries
--   deliveries[].items[] -> purchase_order_delivery_items
--   invoices[]           -> purchase_order_invoices
--   attachments[]        -> purchase_order_attachments
--   deliveryAddress{}    -> delivery_* columns
-- subtotal / vat_amount / total_amount are worked out by triggers, as the
-- pre-save hook did.
-- =============================================================================

create sequence public.po_number_seq;

create table public.purchase_orders (
  id                        uuid primary key default gen_random_uuid(),
  po_number                 text not null unique,
  requisition_id            uuid not null references public.requisitions (id) on delete restrict,
  supplier_id               uuid not null references public.suppliers (id) on delete restrict,

  subtotal                  numeric(16, 2) not null default 0,
  vat_rate                  numeric(5, 2) not null default 5,
  vat_amount                numeric(16, 2) not null default 0,
  total_amount              numeric(16, 2) not null default 0,
  currency                  public.currency_code not null default 'AED',

  payment_terms             public.payment_terms not null default 'NET_30',
  delivery_terms            text,
  warranty_period           text,

  po_date                   date not null default current_date,
  expected_delivery_date    date,
  actual_delivery_date      date,

  delivery_office           text,
  delivery_street           text,
  delivery_city             text,
  delivery_contact_person   text,
  delivery_phone            text,

  status                    public.po_status not null default 'DRAFT',
  approved_by               uuid references public.profiles (id) on delete set null,
  approval_date             timestamptz,

  comments                  text,
  internal_notes            text,
  supplier_notes            text,

  active                    boolean not null default true,
  created_by                uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at                timestamptz not null default now(),
  updated_at                timestamptz not null default now(),

  constraint purchase_orders_subtotal_positive check (subtotal >= 0),
  constraint purchase_orders_vat_rate_range check (vat_rate between 0 and 100),
  constraint purchase_orders_vat_amount_positive check (vat_amount >= 0),
  constraint purchase_orders_total_positive check (total_amount >= 0)
);

create index purchase_orders_requisition_idx on public.purchase_orders (requisition_id);
create index purchase_orders_supplier_status_idx on public.purchase_orders (supplier_id, status);
create index purchase_orders_po_date_idx on public.purchase_orders (po_date desc);

create table public.purchase_order_items (
  id                  uuid primary key default gen_random_uuid(),
  purchase_order_id   uuid not null references public.purchase_orders (id) on delete cascade,
  line_no             integer not null default 1,
  description         text not null,
  quantity            integer not null,
  unit_price          numeric(14, 2) not null,
  total_price         numeric(16, 2) generated always as (quantity * unit_price) stored,
  delivered_quantity  integer not null default 0,
  remaining_quantity  integer generated always as (quantity - delivered_quantity) stored,
  specifications      text,
  part_number         text,

  constraint purchase_order_items_quantity_positive check (quantity >= 1),
  constraint purchase_order_items_unit_price_positive check (unit_price >= 0),
  constraint purchase_order_items_delivered_range check (delivered_quantity between 0 and quantity)
);

create index purchase_order_items_po_idx on public.purchase_order_items (purchase_order_id, line_no);

create table public.purchase_order_deliveries (
  id                  uuid primary key default gen_random_uuid(),
  purchase_order_id   uuid not null references public.purchase_orders (id) on delete cascade,
  delivery_date       timestamptz not null default now(),
  received_by         uuid references public.profiles (id) on delete set null,
  delivery_note       text,
  signature           text
);

create index purchase_order_deliveries_po_idx on public.purchase_order_deliveries (purchase_order_id, delivery_date);

create table public.purchase_order_delivery_items (
  id                  uuid primary key default gen_random_uuid(),
  delivery_id         uuid not null references public.purchase_order_deliveries (id) on delete cascade,
  po_item_id          uuid references public.purchase_order_items (id) on delete set null,
  description         text,
  quantity_delivered  integer not null,
  condition           public.delivery_condition not null default 'GOOD',
  notes               text,

  constraint po_delivery_items_quantity_positive check (quantity_delivered >= 0)
);

create index purchase_order_delivery_items_delivery_idx on public.purchase_order_delivery_items (delivery_id);

create table public.purchase_order_invoices (
  id                  uuid primary key default gen_random_uuid(),
  purchase_order_id   uuid not null references public.purchase_orders (id) on delete cascade,
  invoice_number      text not null,
  invoice_date        date,
  amount              numeric(16, 2) not null,
  status              public.invoice_status not null default 'PENDING',
  paid_date           date,

  constraint purchase_order_invoices_unique unique (purchase_order_id, invoice_number),
  constraint purchase_order_invoices_amount_positive check (amount >= 0)
);

create table public.purchase_order_attachments (
  id                  uuid primary key default gen_random_uuid(),
  purchase_order_id   uuid not null references public.purchase_orders (id) on delete cascade,
  filename            text not null,
  path                text not null, -- Supabase Storage object path
  attachment_type     public.po_attachment_type not null default 'OTHER',
  upload_date         timestamptz not null default now()
);

create index purchase_order_attachments_po_idx on public.purchase_order_attachments (purchase_order_id);

-- ---------------------------------------------------------------------------
-- Triggers
-- ---------------------------------------------------------------------------

-- PO-2026-000001
create or replace function public.set_po_number()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.po_number := public.next_document_number('PO', 'public.po_number_seq', new.created_at);
  return new;
end;
$$;

create trigger purchase_orders_set_number
  before insert on public.purchase_orders
  for each row
  when (new.po_number is null)
  execute function public.set_po_number();

-- VAT and total always follow subtotal and vat_rate.
create or replace function public.calculate_po_totals()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.vat_amount   := round(new.subtotal * new.vat_rate / 100, 2);
  new.total_amount := new.subtotal + new.vat_amount;
  return new;
end;
$$;

create trigger purchase_orders_calculate_totals
  before insert or update on public.purchase_orders
  for each row execute function public.calculate_po_totals();

create trigger purchase_orders_set_updated_at
  before update on public.purchase_orders
  for each row execute function public.set_updated_at();

-- subtotal = sum(items.total_price)
create or replace function public.refresh_po_subtotal()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ids uuid[];
begin
  v_ids := array_remove(array[
    case when tg_op <> 'INSERT' then old.purchase_order_id end,
    case when tg_op <> 'DELETE' then new.purchase_order_id end
  ], null);

  update public.purchase_orders po
  set subtotal = coalesce((
    select sum(i.total_price) from public.purchase_order_items i where i.purchase_order_id = po.id
  ), 0)
  where po.id = any (v_ids);

  return null;
end;
$$;

create trigger purchase_order_items_refresh_subtotal
  after insert or update or delete on public.purchase_order_items
  for each row execute function public.refresh_po_subtotal();

-- ---------------------------------------------------------------------------
-- RLS
-- Admins see and manage everything. Engineers see POs for requisitions in
-- their department. Requesters see POs raised against their own requisitions.
-- ---------------------------------------------------------------------------
create or replace function public.can_view_purchase_order(p_po_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.purchase_orders po
    join public.requisitions r on r.id = po.requisition_id
    where po.id = p_po_id
      and (
        public.is_admin()
        or (public.current_user_role() = 'engineer' and r.department = public.current_user_department())
        or (public.is_active_user() and r.requested_by = auth.uid())
      )
  );
$$;

alter table public.purchase_orders enable row level security;
alter table public.purchase_order_items enable row level security;
alter table public.purchase_order_deliveries enable row level security;
alter table public.purchase_order_delivery_items enable row level security;
alter table public.purchase_order_invoices enable row level security;
alter table public.purchase_order_attachments enable row level security;

create policy "POs visible to admins, department engineers and requester"
  on public.purchase_orders for select
  to authenticated
  using (public.can_view_purchase_order(id));

create policy "Admins manage purchase orders"
  on public.purchase_orders for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "PO items visible with their PO"
  on public.purchase_order_items for select
  to authenticated
  using (public.can_view_purchase_order(purchase_order_id));

create policy "Admins manage PO items"
  on public.purchase_order_items for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "PO deliveries visible with their PO"
  on public.purchase_order_deliveries for select
  to authenticated
  using (public.can_view_purchase_order(purchase_order_id));

create policy "Staff record PO deliveries"
  on public.purchase_order_deliveries for insert
  to authenticated
  with check (public.is_staff() and public.can_view_purchase_order(purchase_order_id));

create policy "Admins manage PO deliveries"
  on public.purchase_order_deliveries for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "PO delivery items visible with their delivery"
  on public.purchase_order_delivery_items for select
  to authenticated
  using (exists (
    select 1 from public.purchase_order_deliveries d
    where d.id = delivery_id and public.can_view_purchase_order(d.purchase_order_id)
  ));

create policy "Staff record PO delivery items"
  on public.purchase_order_delivery_items for insert
  to authenticated
  with check (public.is_staff() and exists (
    select 1 from public.purchase_order_deliveries d
    where d.id = delivery_id and public.can_view_purchase_order(d.purchase_order_id)
  ));

create policy "Admins manage PO delivery items"
  on public.purchase_order_delivery_items for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Admins and department engineers view PO invoices"
  on public.purchase_order_invoices for select
  to authenticated
  using (public.is_staff() and public.can_view_purchase_order(purchase_order_id));

create policy "Admins manage PO invoices"
  on public.purchase_order_invoices for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "PO attachments visible with their PO"
  on public.purchase_order_attachments for select
  to authenticated
  using (public.can_view_purchase_order(purchase_order_id));

create policy "Admins manage PO attachments"
  on public.purchase_order_attachments for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());
