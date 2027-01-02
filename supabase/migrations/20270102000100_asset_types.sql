-- =============================================================================
-- Asset types, and which fields each type uses.
--
-- asset_types is the managed list behind the Type dropdown (Laptop, Phone,
-- Printer...). Each type belongs to a category and carries field_rules: for
-- each configurable asset field, "hidden", "optional" or "required". A field
-- missing from field_rules uses the app's default (app/libs/assetFields.ts).
--
-- assets.asset_type_id links an asset to its type. assets.sub_category and
-- assets.category are kept in step with the type by the database, so reports
-- and searches that read them carry on unchanged.
--
-- Admins manage types and their fields on the app's Asset types page.
-- =============================================================================

-- The asset columns a type can show, hide or require.
create or replace function public.asset_field_rules_valid(p_rules jsonb)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select jsonb_typeof(p_rules) = 'object'
     and not exists (
       select 1
       from jsonb_each_text(p_rules) r
       where r.value not in ('hidden', 'optional', 'required')
          or r.key not in (
            'brand', 'asset_model', 'serial_number', 'asset_tag', 'secondary_asset_tag',
            'processor', 'storage', 'memory', 'imei', 'ip_address', 'sim_number',
            'ownership', 'supplied_via',
            'asset_price', 'depreciation_rate', 'purchase_date', 'warranty_expiry',
            'requisition_no', 'lpo', 'comments'
          )
     );
$$;

create table public.asset_types (
  id           uuid primary key default gen_random_uuid(),
  name         text not null,
  category     public.asset_category not null,
  field_rules  jsonb not null default '{}',
  active       boolean not null default true,
  sort_order   integer not null default 0,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),

  constraint asset_types_name_not_blank check (length(trim(name)) > 0),
  constraint asset_types_field_rules_valid check (public.asset_field_rules_valid(field_rules))
);

create unique index asset_types_name_key on public.asset_types (lower(trim(name)));
create index asset_types_category_idx on public.asset_types (category, active, sort_order, name);

create trigger asset_types_set_updated_at
  before update on public.asset_types
  for each row execute function public.set_updated_at();

alter table public.asset_types enable row level security;

create policy "Signed-in users can view asset types"
  on public.asset_types for select
  to authenticated
  using (true);

create policy "Admins manage asset types"
  on public.asset_types for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

grant select, insert, update, delete on public.asset_types to authenticated;
grant all on public.asset_types to service_role;
revoke all on public.asset_types from anon;

-- ---------------------------------------------------------------------------
-- Types from the ones already typed on assets. A type that was written under
-- more than one category goes under the category most of its assets use.
-- ---------------------------------------------------------------------------
insert into public.asset_types (name, category)
select distinct on (lower(trim(sub_category)))
  trim(sub_category), category
from (
  select sub_category, category, count(*) over (partition by lower(trim(sub_category)), category) as n
  from public.assets
  where nullif(trim(sub_category), '') is not null
) x
order by lower(trim(sub_category)), n desc, category;

-- Start each type off showing the extra fields its assets already use.
update public.asset_types t
set field_rules = coalesce((
  select jsonb_object_agg(f.key, 'optional')
  from (
    select
      count(a.secondary_asset_tag) as tag2,
      count(a.processor)           as cpu,
      count(a.storage)             as disk,
      count(a.memory)              as ram,
      count(a.imei)                as imei,
      count(a.ip_address)          as ip,
      count(a.sim_number)          as sim,
      count(*) filter (where a.ownership <> 'OWNED') as leased,
      count(a.supplied_via)        as via
    from public.assets a
    where lower(trim(a.sub_category)) = lower(trim(t.name))
  ) c
  cross join lateral (values
    ('secondary_asset_tag', c.tag2),
    ('processor',           c.cpu),
    ('storage',             c.disk),
    ('memory',              c.ram),
    ('imei',                c.imei),
    ('ip_address',          c.ip),
    ('sim_number',          c.sim),
    ('ownership',           c.leased),
    ('supplied_via',        c.via)
  ) as f (key, n)
  where f.n > 0
), '{}');

-- ---------------------------------------------------------------------------
-- Link assets to their type.
-- ---------------------------------------------------------------------------
alter table public.assets add column asset_type_id uuid references public.asset_types (id);
create index assets_asset_type_idx on public.assets (asset_type_id);

set session_replication_role = replica;

update public.assets a
set asset_type_id = t.id,
    sub_category  = t.name,
    category      = t.category
from public.asset_types t
where lower(trim(a.sub_category)) = lower(trim(t.name));

set session_replication_role = origin;

-- Name -> type id, adding the type when it is new. For imports and seed.sql,
-- which still write sub_category as text.
create or replace function public.asset_type_id_for(p_name text, p_category public.asset_category)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text := nullif(btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g')), '');
  v_id   uuid;
begin
  if v_name is null then
    return null;
  end if;

  select t.id into v_id from public.asset_types t where lower(trim(t.name)) = lower(v_name);
  if v_id is not null then
    return v_id;
  end if;

  insert into public.asset_types (name, category)
  values (v_name, coalesce(p_category, 'OTHER'))
  on conflict do nothing
  returning id into v_id;

  return coalesce(v_id, (select t.id from public.asset_types t where lower(trim(t.name)) = lower(v_name)));
end;
$$;

revoke execute on function public.asset_type_id_for(text, public.asset_category) from public, anon, authenticated;

-- The type decides an asset's type name and category. A write that only
-- gives the name as text (an import) is matched to a type, or adds one.
create or replace function public.sync_asset_type()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.asset_type_id is null and nullif(trim(new.sub_category), '') is not null then
    new.asset_type_id := public.asset_type_id_for(new.sub_category, new.category);
  end if;

  if new.asset_type_id is not null then
    select t.name, t.category into new.sub_category, new.category
    from public.asset_types t
    where t.id = new.asset_type_id;
  end if;

  return new;
end;
$$;

create trigger assets_sync_type
  before insert or update of asset_type_id, sub_category, category on public.assets
  for each row execute function public.sync_asset_type();

-- Renaming a type, or moving it to another category, updates its assets.
-- Their "last updated" shows the admin who made the change; no history rows
-- are written, since the holder and site stay the same.
create or replace function public.propagate_asset_type()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.name is distinct from old.name or new.category is distinct from old.category then
    update public.assets
    set sub_category = new.name, category = new.category
    where asset_type_id = new.id;
  end if;
  return new;
end;
$$;

create trigger asset_types_propagate
  after update of name, category on public.asset_types
  for each row execute function public.propagate_asset_type();
