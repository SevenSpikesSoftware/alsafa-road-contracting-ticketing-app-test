-- =============================================================================
-- Explicit table, view and sequence grants for the API roles.
--
-- The local Supabase stack gives anon, authenticated and service_role access
-- to every new table in public through default privileges. Hosted projects
-- created more recently do not, so on them the signed-in app could reach no
-- table at all (not even its own profile). This states the access the app
-- relies on instead of depending on project defaults.
--
-- Row-level security still decides which rows each person sees: every table
-- in public has RLS enabled with policies, and every view is
-- security_invoker. anon gets nothing; the app reads data only when signed
-- in, and sign-up goes through Supabase Auth.
-- =============================================================================

grant usage on schema public to authenticated, service_role;

grant select, insert, update, delete on all tables in schema public to authenticated;
grant all on all tables in schema public to service_role;

-- Document numbers (AST-, REQ-, PO-, SUP-) come from sequences that the
-- insert triggers call as the signed-in user.
grant usage, select on all sequences in schema public to authenticated, service_role;

-- Tables, views and sequences added by later migrations get the same access.
alter default privileges in schema public
  grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema public
  grant all on tables to service_role;
alter default privileges in schema public
  grant usage, select on sequences to authenticated, service_role;
