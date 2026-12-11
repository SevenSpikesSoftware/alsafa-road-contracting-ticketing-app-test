-- =============================================================================
-- Suppliers (replaces app/(models)/Supplier.ts)
--
-- The embedded contactPerson and address objects become columns.
-- bankDetails moves to its own table so only admins can read it.
-- documents[] becomes supplier_documents.
-- =============================================================================

create sequence public.supplier_code_seq;

create table public.suppliers (
  id                     uuid primary key default gen_random_uuid(),
  supplier_code          text not null unique,
  company_name           text not null,
  trade_name             text,

  -- contactPerson
  contact_name           text not null,
  contact_title          text,
  contact_email          text not null,
  contact_phone          text not null,
  contact_mobile         text,

  -- address
  address_street         text,
  address_city           text,
  address_state          text,
  address_country        text not null default 'UAE',
  address_postal_code    text,
  address_po_box         text,

  -- registration
  business_license       text,
  tax_number             text,
  vat_number             text,
  trade_number           text,
  establishment_card     text,

  categories             public.procurement_category[] not null default '{}',
  specializations        text[] not null default '{}',

  payment_terms          public.payment_terms not null default 'NET_30',
  currency               public.currency_code not null default 'AED',
  credit_limit           numeric(14, 2) not null default 0,

  -- performance
  rating                 numeric(3, 2) not null default 3,
  total_orders           integer not null default 0,
  total_value            numeric(16, 2) not null default 0,
  on_time_delivery_rate  numeric(5, 2) not null default 0,
  quality_rating         numeric(3, 2) not null default 0,

  status                 public.supplier_status not null default 'PENDING',
  approved_by            uuid references public.profiles (id) on delete set null,
  approved_date          timestamptz,

  active                 boolean not null default true,
  created_by             uuid default auth.uid() references public.profiles (id) on delete set null,
  last_updated_by        uuid references public.profiles (id) on delete set null,
  created_at             timestamptz not null default now(),
  updated_at             timestamptz not null default now(),

  constraint suppliers_code_uppercase check (supplier_code = upper(supplier_code)),
  constraint suppliers_company_name_not_blank check (length(trim(company_name)) > 0),
  constraint suppliers_contact_email_lowercase check (contact_email = lower(contact_email)),
  constraint suppliers_credit_limit_positive check (credit_limit >= 0),
  constraint suppliers_rating_range check (rating between 1 and 5),
  constraint suppliers_total_orders_positive check (total_orders >= 0),
  constraint suppliers_total_value_positive check (total_value >= 0),
  constraint suppliers_on_time_rate_range check (on_time_delivery_rate between 0 and 100),
  constraint suppliers_quality_rating_range check (quality_rating between 0 and 5)
);

create index suppliers_company_name_idx on public.suppliers (company_name);
create index suppliers_status_idx on public.suppliers (status);
create index suppliers_categories_idx on public.suppliers using gin (categories);
create index suppliers_contact_email_idx on public.suppliers (contact_email);

-- Supplier code: SUP0001, SUP0002, ...
create or replace function public.set_supplier_code()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.supplier_code := 'SUP' || lpad(nextval('public.supplier_code_seq')::text, 4, '0');
  return new;
end;
$$;

create trigger suppliers_set_code
  before insert on public.suppliers
  for each row
  when (new.supplier_code is null)
  execute function public.set_supplier_code();

create or replace function public.set_last_updated_by()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if auth.uid() is not null then
    new.last_updated_by := auth.uid();
  end if;
  return new;
end;
$$;

create trigger suppliers_set_updated_at
  before update on public.suppliers
  for each row execute function public.set_updated_at();

create trigger suppliers_set_last_updated_by
  before update on public.suppliers
  for each row execute function public.set_last_updated_by();

-- ---------------------------------------------------------------------------
-- Bank details (admin only)
-- ---------------------------------------------------------------------------
create table public.supplier_bank_details (
  supplier_id          uuid primary key references public.suppliers (id) on delete cascade,
  bank_name            text,
  account_number       text,
  iban                 text,
  swift_code           text,
  account_holder_name  text,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);

create trigger supplier_bank_details_set_updated_at
  before update on public.supplier_bank_details
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Documents
-- ---------------------------------------------------------------------------
create table public.supplier_documents (
  id             uuid primary key default gen_random_uuid(),
  supplier_id    uuid not null references public.suppliers (id) on delete cascade,
  document_type  public.supplier_document_type not null default 'OTHER',
  filename       text not null,
  path           text not null, -- Supabase Storage object path
  upload_date    timestamptz not null default now(),
  expiry_date    date
);

create index supplier_documents_supplier_idx on public.supplier_documents (supplier_id);
create index supplier_documents_expiry_idx on public.supplier_documents (expiry_date)
  where expiry_date is not null;

-- ---------------------------------------------------------------------------
-- RLS: staff read; admins write.
-- ---------------------------------------------------------------------------
alter table public.suppliers enable row level security;
alter table public.supplier_bank_details enable row level security;
alter table public.supplier_documents enable row level security;

create policy "Staff can view suppliers"
  on public.suppliers for select
  to authenticated
  using (public.is_staff());

create policy "Admins manage suppliers"
  on public.suppliers for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Admins manage supplier bank details"
  on public.supplier_bank_details for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Staff can view supplier documents"
  on public.supplier_documents for select
  to authenticated
  using (public.is_staff());

create policy "Admins manage supplier documents"
  on public.supplier_documents for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());
