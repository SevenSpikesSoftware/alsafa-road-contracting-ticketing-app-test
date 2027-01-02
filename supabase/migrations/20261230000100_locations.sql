-- =============================================================================
-- Locations: the sites and offices that the Site dropdowns offer, on tickets,
-- assets, hand-overs and the staff directory.
--
-- Records still store the site as text, so older values that are not in this
-- list stay as they were. Admins look after the list in the Supabase table
-- editor: hide a site by setting active = false rather than deleting it.
-- =============================================================================

create table public.locations (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  country     text not null default 'UAE',
  active      boolean not null default true,
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),

  constraint locations_name_not_blank check (length(trim(name)) > 0),
  constraint locations_country_not_blank check (length(trim(country)) > 0)
);

create unique index locations_name_key on public.locations (lower(trim(name)));
create index locations_active_idx on public.locations (active, country, sort_order, name);

create trigger locations_set_updated_at
  before update on public.locations
  for each row execute function public.set_updated_at();

alter table public.locations enable row level security;

create policy "Signed-in users can view locations"
  on public.locations for select
  to authenticated
  using (true);

create policy "Admins manage locations"
  on public.locations for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

grant select, insert, update, delete on public.locations to authenticated;
grant all on public.locations to service_role;
revoke all on public.locations from anon;
