# Supabase database

Postgres schema and demo data that replace the MongoDB/Mongoose models in `app/(models)`.

## Setup

```bash
npx supabase init        # creates supabase/config.toml (keeps migrations/ and seed.sql)
npx supabase start       # local stack (needs Docker)
npx supabase db reset    # applies migrations/ then seed.sql
```

Hosted project: `npx supabase link --project-ref <ref>` then `npx supabase db push`.
To load the demo data as well, run `npx supabase db push --include-seed`, or paste `seed.sql` into the SQL editor.

## Migrations

| File | Contents |
| --- | --- |
| `…0100_enums_and_shared_functions` | All enums, `set_updated_at()`, document-number generator |
| `…0200_profiles` | `profiles` (1:1 with `auth.users`), role helpers (`is_admin()`, `is_staff()`, …), auto-profile trigger |
| `…0300_tickets` | `tickets` and field-level update rules per role |
| `…0400_suppliers` | `suppliers`, `supplier_bank_details` (admin only), `supplier_documents` |
| `…0500_budgets` | `budgets` (generated `available_amount`), categories, approval limits |
| `…0600_requisitions` | `requisitions`, items, approvals, attachments, history (audit trigger) |
| `…0700_purchase_orders` | `purchase_orders`, items, deliveries, delivery items, invoices, attachments |
| `…0800_assets` | `assets` and the `depreciated_value(assets)` computed field |
| `…0900_app_support` | Requisition helpers used by the API |
| `20261217…0100_it_asset_register` | IT register columns on `assets`, holder history (`asset_assignments`), `software_licenses`, raw import rows |
| `20261217…0200_employees` | Staff directory (`employees`), auto-linking of holders, `employee_review`, `merge_employees()` |
| `20261224…0100_asset_checkout_and_overview` | `checkout_asset()` / `checkin_asset()`, `employee_directory` view, `asset_overview()` for the asset dashboard |
| `20261228…0100_explicit_api_grants` | Grants `authenticated` / `service_role` access to tables, views and sequences (hosted projects no longer do this by default; RLS still applies) |
| `20261230…0100_locations` | `locations` table behind the Site dropdowns; everyone signed in reads it, admins change it (hide a site with `active = false`) |
| `20261231…0100_location_links` | Site columns on tickets, assets, employees, asset history, requisitions and POs become `location_id` links to `locations`; old text matched by name, unmatched text kept as hidden locations; `office_location` enum dropped |
| `20270102…0100_asset_types` | `asset_types` (name, category, `field_rules`: hidden / optional / required per asset field); `assets.asset_type_id`, with `sub_category` and `category` kept in step by trigger; admins manage it on the Asset types page |

Triggers do the work that the Mongoose hooks used to do:

- **Document numbers**: `REQ-2026-000001`, `PO-2026-000001`, `AST-2026-000001`, `SUP0001`. These come from sequences, so they stay unique under concurrent inserts.
- **Totals**: requisition `total_amount`, PO `subtotal` / `vat_amount` / `total_amount`.
- **Requester details**: `staff_name`, `email_id` and `department` on new requisitions.
- **Assignment fields**: `is_assigned`, `assigned_date`, `assigned_by` on assets.
- **`updated_at`** on every table.

## Access rules (RLS)

The rules match the old API routes, so they hold even when the browser talks to Supabase directly.

| | admin | engineer | user |
| --- | --- | --- | --- |
| Tickets | all | all; may change only status, progress, assignee | own; may change only title, description, category, country, location |
| Requisitions | all | own department | own; edit only while `DRAFT`, then only submit/cancel or soft-delete |
| Assets | all | own department (create/update) | assigned to them (read only) |
| Suppliers | all + bank details | read (no bank details) | none |
| Budgets | all | own department | budgets they manage |
| Purchase orders | all | own department's requisitions | POs on their own requisitions (no invoices) |

Roles come from `raw_app_meta_data.role`. Users cannot set or change their own role or department; admins change them in `profiles`. Inactive profiles (`active = false`) lose all access.

## Demo accounts

All demo accounts use the password **`password123`**.

| Email | Role | Department |
| --- | --- | --- |
| admin@alsafa.com | admin | IT |
| emmanuel.lim@alsafa.com | admin | IT |
| sam.carter@alsafa.com | admin | IT |
| engineer@alsafa.com | engineer | IT |
| omar.haddad@alsafa.com | engineer | ENGINEERING |
| fatima.alzahra@alsafa.com | engineer | MAINTENANCE |
| user@alsafa.com | user | OPERATIONS |
| ahmed.saeed@alsafa.com | user | IT |
| priya.nair@alsafa.com | user | FINANCE |
| john.mathew@alsafa.com | user | PROJECT_MANAGEMENT |
| sara.khalil@alsafa.com | user | SAFETY |
| khalid.mansoor@alsafa.com | user (inactive) | OPERATIONS |

The demo data has 16 tickets, 7 suppliers, 5 budgets, 12 requisitions covering every main status, 4 purchase orders (with partial delivery and invoices) and 22 assets covering every asset status.
Every row has a date relative to the day you seed, so the demo always looks current.
