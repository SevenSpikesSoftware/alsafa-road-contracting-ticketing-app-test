-- =============================================================================
-- Enums and shared helper functions
-- Mirrors the enum lists defined in app/(models)/*.ts and app/types/index.ts
-- =============================================================================

create extension if not exists pgcrypto with schema extensions;

-- ---------------------------------------------------------------------------
-- Shared enums
-- ---------------------------------------------------------------------------
create type public.user_role as enum ('admin', 'engineer', 'user');

create type public.department as enum (
  'ADMINISTRATION',
  'ENGINEERING',
  'OPERATIONS',
  'FINANCE',
  'HR',
  'IT',
  'PROCUREMENT',
  'PROJECT_MANAGEMENT',
  'QUALITY_CONTROL',
  'SAFETY',
  'MAINTENANCE'
);

create type public.currency_code as enum ('AED', 'USD', 'EUR', 'SAR', 'QAR');

create type public.payment_terms as enum (
  'NET_15', 'NET_30', 'NET_45', 'NET_60', 'ADVANCE', 'COD'
);

-- ---------------------------------------------------------------------------
-- Tickets
-- ---------------------------------------------------------------------------
create type public.ticket_category as enum (
  'Hardware Problem',
  'Software Issue',
  'Network Issue',
  'Road Construction',
  'Equipment Maintenance',
  'Safety Issue',
  'Other'
);

create type public.ticket_status as enum ('Not Started', 'In Progress', 'Completed');

-- ---------------------------------------------------------------------------
-- Assets
-- ---------------------------------------------------------------------------
create type public.asset_category as enum (
  'CONSTRUCTION_EQUIPMENT',
  'VEHICLES',
  'IT_EQUIPMENT',
  'OFFICE_FURNITURE',
  'TOOLS',
  'MACHINERY',
  'SAFETY_EQUIPMENT',
  'ELECTRICAL_EQUIPMENT',
  'OTHER'
);

create type public.asset_status as enum (
  'ACTIVE',
  'INACTIVE',
  'UNDER_MAINTENANCE',
  'DISPOSED',
  'LOST',
  'DAMAGED',
  'ON_LOAN',
  'RETIRED'
);

-- ---------------------------------------------------------------------------
-- Procurement (requisitions, suppliers)
-- ---------------------------------------------------------------------------
create type public.procurement_category as enum (
  'HARDWARE',
  'ACCESSORIES',
  'SOFTWARE',
  'SERVICES',
  'EQUIPMENT',
  'SUPPLIES',
  'MAINTENANCE',
  'CONSTRUCTION_MATERIALS',
  'SAFETY_EQUIPMENT',
  'OFFICE_SUPPLIES',
  'VEHICLES',
  'OTHER'
);

create type public.requisition_sub_category as enum (
  'MONITOR',
  'CABLES',
  'KEYBOARDS',
  'MOUSE',
  'COMPUTERS',
  'NETWORK_EQUIPMENT',
  'TOOLS',
  'CONSUMABLES',
  'SPARE_PARTS',
  'OTHER'
);

create type public.office_location as enum (
  'WARSAN_3_SITE_OFFICE',
  'JORDAN_OFFICE',
  'MAIN_OFFICE',
  'SITE_OFFICE_1',
  'SITE_OFFICE_2',
  'WAREHOUSE',
  'OTHER'
);

create type public.requisition_status as enum (
  'DRAFT',
  'SUBMITTED',
  'PENDING_SUPERVISOR_APPROVAL',
  'PENDING_MANAGER_APPROVAL',
  'PENDING_FINANCE_APPROVAL',
  'APPROVED',
  'REJECTED',
  'PROCUREMENT_IN_PROGRESS',
  'PO_ISSUED',
  'DELIVERED',
  'PARTIALLY_DELIVERED',
  'COMPLETED',
  'CANCELLED'
);

create type public.requisition_priority as enum (
  'LOW', 'NORMAL', 'HIGH', 'URGENT', 'EMERGENCY'
);

create type public.approval_action as enum ('APPROVED', 'REJECTED', 'REQUEST_CHANGES');

create type public.supplier_status as enum (
  'PENDING', 'APPROVED', 'REJECTED', 'SUSPENDED', 'BLACKLISTED'
);

create type public.supplier_document_type as enum (
  'BUSINESS_LICENSE',
  'VAT_CERTIFICATE',
  'TRADE_LICENSE',
  'ESTABLISHMENT_CARD',
  'BANK_CERTIFICATE',
  'CATALOGUE',
  'CERTIFICATIONS',
  'OTHER'
);

-- ---------------------------------------------------------------------------
-- Budgets & purchase orders
-- ---------------------------------------------------------------------------
create type public.budget_status as enum ('DRAFT', 'APPROVED', 'ACTIVE', 'FROZEN', 'CLOSED');

create type public.po_status as enum (
  'DRAFT',
  'SENT_TO_SUPPLIER',
  'ACKNOWLEDGED',
  'IN_PRODUCTION',
  'SHIPPED',
  'PARTIALLY_DELIVERED',
  'DELIVERED',
  'COMPLETED',
  'CANCELLED'
);

create type public.delivery_condition as enum ('GOOD', 'DAMAGED', 'INCOMPLETE');

create type public.invoice_status as enum ('PENDING', 'PAID', 'OVERDUE');

create type public.po_attachment_type as enum (
  'PO_DOCUMENT', 'QUOTATION', 'DELIVERY_NOTE', 'INVOICE', 'OTHER'
);

-- ---------------------------------------------------------------------------
-- Shared trigger: keep updated_at current (replaces Mongoose `timestamps`)
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Document number generator, e.g. REQ-2026-000001.
-- Replaces the `count + 1` logic in the Mongoose pre-save hooks, which is not
-- safe under concurrent inserts. The year comes from the row's created_at.
-- ---------------------------------------------------------------------------
create or replace function public.next_document_number(
  p_prefix text,
  p_sequence regclass,
  p_at timestamptz default now()
)
returns text
language sql
volatile
set search_path = ''
as $$
  select format(
    '%s-%s-%s',
    p_prefix,
    extract(year from coalesce(p_at, now()))::int,
    lpad(nextval(p_sequence)::text, 6, '0')
  );
$$;
