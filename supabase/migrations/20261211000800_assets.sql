-- =============================================================================
-- Assets (replaces app/(models)/Assets.ts)
-- Access rules mirror app/api/assets/route.ts and [id]/route.ts
--
-- requisition_no and lpo stay as free text, as the app uses them now.
-- The optional requisition_id / purchase_order_id foreign keys let new code
-- link an asset to the records it came from.
-- =============================================================================

create sequence public.asset_number_seq;

create table public.assets (
  id                 uuid primary key default gen_random_uuid(),
  asset_number       text not null unique,
  category           public.asset_category not null,
  sub_category       text,

  requisition_no     text not null,
  lpo                text not null,
  requisition_id     uuid references public.requisitions (id) on delete set null,
  purchase_order_id  uuid references public.purchase_orders (id) on delete set null,

  asset_status       public.asset_status not null default 'ACTIVE',
  asset_price        numeric(14, 2) not null,
  comments           varchar(500),

  is_assigned        boolean not null default false, -- kept in step with assigned_to by trigger
  assigned_to        uuid references public.profiles (id) on delete set null,
  assigned_date      timestamptz,
  assigned_by        uuid references public.profiles (id) on delete set null,

  brand              text,
  asset_model        text,
  serial_number      text,
  purchase_date      date,
  warranty_expiry    date,

  location           text not null,
  department         public.department not null,
  depreciation_rate  numeric(5, 2) not null default 0, -- % per year, straight line
  current_value      numeric(14, 2),                    -- defaults to asset_price

  created_by         uuid not null default auth.uid() references public.profiles (id) on delete restrict,
  last_updated_by    uuid references public.profiles (id) on delete set null,
  active             boolean not null default true,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),

  constraint assets_requisition_no_not_blank check (length(trim(requisition_no)) > 0),
  constraint assets_lpo_not_blank check (length(trim(lpo)) > 0),
  constraint assets_location_not_blank check (length(trim(location)) > 0),
  constraint assets_price_positive check (asset_price >= 0),
  constraint assets_current_value_positive check (current_value is null or current_value >= 0),
  constraint assets_depreciation_range check (depreciation_rate between 0 and 100),
  constraint assets_warranty_after_purchase check (
    warranty_expiry is null or purchase_date is null or warranty_expiry >= purchase_date
  )
);

create index assets_category_idx on public.assets (category, sub_category);
create index assets_status_idx on public.assets (asset_status);
create index assets_assigned_idx on public.assets (assigned_to, is_assigned);
create index assets_department_location_idx on public.assets (department, location);
create index assets_created_at_idx on public.assets (created_at desc);
create index assets_serial_number_idx on public.assets (serial_number) where serial_number is not null;
create index assets_requisition_idx on public.assets (requisition_id) where requisition_id is not null;
create index assets_warranty_expiry_idx on public.assets (warranty_expiry) where warranty_expiry is not null;

-- ---------------------------------------------------------------------------
-- Triggers
-- ---------------------------------------------------------------------------

-- AST-2026-000001 (the Mongoose pre-save format)
create or replace function public.set_asset_number()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.asset_number := public.next_document_number('AST', 'public.asset_number_seq', new.created_at);
  return new;
end;
$$;

create trigger assets_set_number
  before insert on public.assets
  for each row
  when (new.asset_number is null)
  execute function public.set_asset_number();

-- Defaults and assignment bookkeeping that the API routes handled by hand.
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

  new.is_assigned := new.assigned_to is not null;

  if new.assigned_to is null then
    new.assigned_date := null;
    new.assigned_by   := null;
  elsif tg_op = 'INSERT' then
    new.assigned_date := coalesce(new.assigned_date, now());
    new.assigned_by   := coalesce(new.assigned_by, auth.uid());
  elsif new.assigned_to is distinct from old.assigned_to then
    -- Reassigned: stamp date/assigner unless the caller supplied new ones.
    if new.assigned_date is not distinct from old.assigned_date then
      new.assigned_date := now();
    end if;
    if new.assigned_by is not distinct from old.assigned_by then
      new.assigned_by := auth.uid();
    end if;
  end if;

  return new;
end;
$$;

create trigger assets_prepare
  before insert or update on public.assets
  for each row execute function public.prepare_asset();

create trigger assets_set_updated_at
  before update on public.assets
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Depreciated value (port of AssetSchema.methods.calculateCurrentValue).
-- Supabase exposes this as a computed field:
--   supabase.from('assets').select('*, depreciated_value')
-- ---------------------------------------------------------------------------
create or replace function public.depreciated_value(a public.assets)
returns numeric
language sql
stable
set search_path = ''
as $$
  select case
    when a.purchase_date is null or a.depreciation_rate = 0 then a.asset_price
    else round(greatest(
      0,
      a.asset_price - a.asset_price * (a.depreciation_rate / 100)
        * ((current_date - a.purchase_date)::numeric / 365)
    ), 2)
  end;
$$;

-- ---------------------------------------------------------------------------
-- RLS
--   admin    -> all assets, full control
--   engineer -> assets in their department; create/update there
--   user     -> assets assigned to them (read only)
-- The old POST route let any signed-in user create an asset. Here only staff
-- can.
-- ---------------------------------------------------------------------------
alter table public.assets enable row level security;

create policy "Assets visible to admins, department engineers and assignee"
  on public.assets for select
  to authenticated
  using (
    public.is_admin()
    or (public.current_user_role() = 'engineer' and department = public.current_user_department())
    or (public.is_active_user() and assigned_to = auth.uid())
  );

create policy "Staff create assets"
  on public.assets for insert
  to authenticated
  with check (
    created_by = auth.uid()
    and (
      public.is_admin()
      or (public.current_user_role() = 'engineer' and department = public.current_user_department())
    )
  );

create policy "Staff update assets"
  on public.assets for update
  to authenticated
  using (
    public.is_admin()
    or (public.current_user_role() = 'engineer' and department = public.current_user_department())
  )
  with check (
    public.is_admin()
    or (public.current_user_role() = 'engineer' and department = public.current_user_department())
  );

create policy "Admins delete assets"
  on public.assets for delete
  to authenticated
  using (public.is_admin());
