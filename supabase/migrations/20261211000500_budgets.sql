-- =============================================================================
-- Budgets (replaces app/(models)/Budget.ts)
--
-- available_amount is now a generated column instead of a pre-save hook.
-- categories[] and approvalLimits[] become child tables.
-- The Mongo model referenced a "Project" model that does not exist, so
-- project_id is kept as a plain uuid with no foreign key for now.
-- =============================================================================

create table public.budgets (
  id                uuid primary key default gen_random_uuid(),
  budget_code       text not null unique,
  budget_name       text not null,
  description       text,
  department        public.department not null,
  cost_center       text not null,
  project_id        uuid,

  total_budget      numeric(16, 2) not null,
  allocated_amount  numeric(16, 2) not null default 0,
  committed_amount  numeric(16, 2) not null default 0,
  spent_amount      numeric(16, 2) not null default 0,
  available_amount  numeric(16, 2) generated always as (
    total_budget - allocated_amount - committed_amount - spent_amount
  ) stored,

  fiscal_year       integer not null default extract(year from now())::int,
  start_date        date not null,
  end_date          date not null,

  budget_manager    uuid not null references public.profiles (id) on delete restrict,
  status            public.budget_status not null default 'DRAFT',
  active            boolean not null default true,
  created_by        uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),

  constraint budgets_code_uppercase check (budget_code = upper(budget_code)),
  constraint budgets_total_positive check (total_budget >= 0),
  constraint budgets_allocated_positive check (allocated_amount >= 0),
  constraint budgets_committed_positive check (committed_amount >= 0),
  constraint budgets_spent_positive check (spent_amount >= 0),
  constraint budgets_date_range check (end_date >= start_date)
);

create index budgets_department_fiscal_year_idx on public.budgets (department, fiscal_year);
create index budgets_cost_center_status_idx on public.budgets (cost_center, status);
create index budgets_manager_idx on public.budgets (budget_manager);

create trigger budgets_set_updated_at
  before update on public.budgets
  for each row execute function public.set_updated_at();

create table public.budget_categories (
  id                uuid primary key default gen_random_uuid(),
  budget_id         uuid not null references public.budgets (id) on delete cascade,
  category          text not null,
  allocated_amount  numeric(16, 2) not null default 0,
  spent_amount      numeric(16, 2) not null default 0,

  constraint budget_categories_unique unique (budget_id, category),
  constraint budget_categories_allocated_positive check (allocated_amount >= 0),
  constraint budget_categories_spent_positive check (spent_amount >= 0)
);

create table public.budget_approval_limits (
  id          uuid primary key default gen_random_uuid(),
  budget_id   uuid not null references public.budgets (id) on delete cascade,
  role        text not null, -- free text in the Mongo model (e.g. SUPERVISOR, MANAGER, FINANCE)
  max_amount  numeric(16, 2) not null,

  constraint budget_approval_limits_unique unique (budget_id, role),
  constraint budget_approval_limits_amount_positive check (max_amount >= 0)
);

-- ---------------------------------------------------------------------------
-- RLS: admins see everything, engineers see their department, budget
-- managers see their own budgets. Only admins write.
-- ---------------------------------------------------------------------------
alter table public.budgets enable row level security;
alter table public.budget_categories enable row level security;
alter table public.budget_approval_limits enable row level security;

create policy "Budgets visible to admins, department engineers and managers"
  on public.budgets for select
  to authenticated
  using (
    public.is_admin()
    or (public.current_user_role() = 'engineer' and department = public.current_user_department())
    or (public.is_active_user() and budget_manager = auth.uid())
  );

create policy "Admins manage budgets"
  on public.budgets for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Budget categories follow budget visibility"
  on public.budget_categories for select
  to authenticated
  using (exists (select 1 from public.budgets b where b.id = budget_id));

create policy "Admins manage budget categories"
  on public.budget_categories for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Budget approval limits follow budget visibility"
  on public.budget_approval_limits for select
  to authenticated
  using (exists (select 1 from public.budgets b where b.id = budget_id));

create policy "Admins manage budget approval limits"
  on public.budget_approval_limits for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());
