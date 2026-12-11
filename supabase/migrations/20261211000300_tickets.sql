-- =============================================================================
-- Tickets (replaces app/(models)/Ticket.ts)
-- Access rules mirror app/api/Tickets/route.ts and app/api/Tickets/[id]/route.ts
-- =============================================================================

create table public.tickets (
  id           uuid primary key default gen_random_uuid(),
  title        varchar(200) not null,
  description  varchar(2000) not null,
  category     public.ticket_category not null,
  priority     smallint not null default 1,
  progress     smallint not null default 0,
  status       public.ticket_status not null default 'Not Started',
  country      text not null default 'UAE',
  location     text not null,
  created_by   uuid not null default auth.uid() references public.profiles (id) on delete restrict,
  assigned_to  uuid references public.profiles (id) on delete set null,
  active       boolean not null default true,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),

  constraint tickets_title_not_blank check (length(trim(title)) > 0),
  constraint tickets_location_not_blank check (length(trim(location)) > 0),
  constraint tickets_priority_range check (priority between 1 and 5),
  constraint tickets_progress_range check (progress between 0 and 100)
);

create index tickets_created_by_active_idx on public.tickets (created_by, active);
create index tickets_assigned_to_status_idx on public.tickets (assigned_to, status);
create index tickets_status_priority_idx on public.tickets (status, priority desc);
create index tickets_created_at_idx on public.tickets (created_at desc);

create trigger tickets_set_updated_at
  before update on public.tickets
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Field-level rules from PUT /api/Tickets/[id]:
--   admin    -> any field
--   engineer -> status, progress, assigned_to only
--   user     -> title, description, category, country, location (own tickets)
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
        new.country, new.location, new.active)
       is distinct from
       (old.title, old.description, old.category, old.priority,
        old.country, old.location, old.active) then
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

create trigger tickets_enforce_update_rules
  before update on public.tickets
  for each row execute function public.enforce_ticket_update_rules();

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
alter table public.tickets enable row level security;

create policy "Staff see all tickets; users see their own"
  on public.tickets for select
  to authenticated
  using (public.is_staff() or (public.is_active_user() and created_by = auth.uid()));

create policy "Active users can create tickets as themselves"
  on public.tickets for insert
  to authenticated
  with check (public.is_active_user() and created_by = auth.uid());

create policy "Staff update any ticket; users update their own"
  on public.tickets for update
  to authenticated
  using (public.is_staff() or (public.is_active_user() and created_by = auth.uid()))
  with check (public.is_staff() or (public.is_active_user() and created_by = auth.uid()));

create policy "Admins delete any ticket; users delete their own"
  on public.tickets for delete
  to authenticated
  using (public.is_admin() or (public.is_active_user() and created_by = auth.uid()));
