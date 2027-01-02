-- =============================================================================
-- Demo seed data for the Al-Safa Road Contracting ticketing app
--
-- Local:  `supabase db reset` runs migrations and then this file.
-- Remote: `supabase db reset --linked` (wipes the remote DB), or paste this
--         file into the dashboard SQL editor on an empty database.
--
-- Every demo account uses the password: password123
--
-- Document numbers (REQ-/PO-/AST-/SUP), totals, VAT, requester details and
-- requisition history are filled in by the triggers in the migrations.
-- Dates are relative to now() so the demo always looks recent.
-- =============================================================================

-- The seed writes its own created_at/updated_at values. The total and number
-- back-fills below would otherwise stamp every row's updated_at with now(),
-- so these triggers are paused while seeding and switched back on at the end.
alter table public.profiles disable trigger profiles_set_updated_at;
alter table public.requisitions disable trigger requisitions_set_updated_at;
alter table public.purchase_orders disable trigger purchase_orders_set_updated_at;
alter table public.assets disable trigger assets_set_updated_at;

-- -----------------------------------------------------------------------------
-- 1. Users (auth.users + auth.identities). Profiles come from the
--    on_auth_user_created trigger, which reads role/department from
--    raw_app_meta_data.
-- -----------------------------------------------------------------------------
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change
)
select
  '00000000-0000-0000-0000-000000000000',
  u.id,
  'authenticated',
  'authenticated',
  u.email,
  extensions.crypt('password123', extensions.gen_salt('bf')),
  now(),
  jsonb_build_object('provider', 'email', 'providers', jsonb_build_array('email'),
                     'role', u.app_role, 'department', u.department),
  jsonb_build_object('name', u.name),
  now() - interval '120 days',
  now() - interval '120 days',
  '', '', '', ''
from (values
  ('a0000000-0000-4000-8000-000000000001'::uuid, 'admin@alsafa.com',          'Administrator',    'admin',    'IT'),
  ('a0000000-0000-4000-8000-000000000002'::uuid, 'emmanuel.lim@alsafa.com',   'Emmanuel Lim',     'admin',    'IT'),
  ('a0000000-0000-4000-8000-000000000003'::uuid, 'sam.carter@alsafa.com',    'Sam Carter',      'admin',    'IT'),
  ('a0000000-0000-4000-8000-000000000004'::uuid, 'engineer@alsafa.com',       'Engineer',         'engineer', 'IT'),
  ('a0000000-0000-4000-8000-000000000005'::uuid, 'omar.haddad@alsafa.com',    'Omar Haddad',      'engineer', 'ENGINEERING'),
  ('a0000000-0000-4000-8000-000000000006'::uuid, 'fatima.alzahra@alsafa.com', 'Fatima Al Zahra',  'engineer', 'MAINTENANCE'),
  ('a0000000-0000-4000-8000-000000000007'::uuid, 'user@alsafa.com',           'Regular User',     'user',     'OPERATIONS'),
  ('a0000000-0000-4000-8000-000000000008'::uuid, 'ahmed.saeed@alsafa.com',    'Ahmed Saeed',      'user',     'IT'),
  ('a0000000-0000-4000-8000-000000000009'::uuid, 'priya.nair@alsafa.com',     'Priya Nair',       'user',     'FINANCE'),
  ('a0000000-0000-4000-8000-000000000010'::uuid, 'john.mathew@alsafa.com',    'John Mathew',      'user',     'PROJECT_MANAGEMENT'),
  ('a0000000-0000-4000-8000-000000000011'::uuid, 'sara.khalil@alsafa.com',    'Sara Khalil',      'user',     'SAFETY'),
  ('a0000000-0000-4000-8000-000000000012'::uuid, 'khalid.mansoor@alsafa.com', 'Khalid Mansoor',   'user',     'OPERATIONS')
) as u (id, email, name, app_role, department);

insert into auth.identities (
  id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at
)
select
  gen_random_uuid(),
  u.id,
  u.id::text,
  'email',
  jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true),
  now(),
  u.created_at,
  u.created_at
from auth.users u
where u.id::text like 'a0000000-0000-4000-8000-%';

-- A deactivated account, to show that inactive users lose access.
update public.profiles set active = false
where id = 'a0000000-0000-4000-8000-000000000012';

-- -----------------------------------------------------------------------------
-- Sites (demo). Records below find them by name with location_id_for().
-- -----------------------------------------------------------------------------
insert into public.locations (name, country, sort_order) values
  ('Main Office - Al Quoz', 'UAE', 10),
  ('IT Store - Main Office', 'UAE', 11),
  ('Warsan 3 Site Office', 'UAE', 20),
  ('Site Office 1 - Dubai South', 'UAE', 30),
  ('Site Office 2 - Hatta Road', 'UAE', 31),
  ('Al Khawaneej Road Project', 'UAE', 40),
  ('Warehouse - Jebel Ali', 'UAE', 50),
  ('Jordan Office - Amman', 'Jordan', 10);

-- -----------------------------------------------------------------------------
-- 2. Tickets
-- -----------------------------------------------------------------------------
insert into public.tickets
  (title, description, category, priority, progress, status, country, location_id,
   created_by, assigned_to, created_at, updated_at)
values
  ('Laptop not powering on',
   'My HP EliteBook will not turn on even when plugged in. The charging light blinks amber three times.',
   'Hardware Problem', 4, 60, 'In Progress', 'UAE', public.location_id_for('Main Office - Al Quoz', 'UAE'),
   'a0000000-0000-4000-8000-000000000007', 'a0000000-0000-4000-8000-000000000004',
   now() - interval '6 days', now() - interval '1 day'),

  ('Outlook keeps asking for password',
   'Since this morning Outlook prompts for my password every few minutes and will not sync.',
   'Software Issue', 3, 100, 'Completed', 'UAE', public.location_id_for('Main Office - Al Quoz', 'UAE'),
   'a0000000-0000-4000-8000-000000000009', 'a0000000-0000-4000-8000-000000000004',
   now() - interval '21 days', now() - interval '20 days'),

  ('No internet at Warsan 3 site office',
   'The whole site office has lost internet. The router shows a red WAN light. About 15 people are affected.',
   'Network Issue', 5, 30, 'In Progress', 'UAE', public.location_id_for('Warsan 3 Site Office', 'UAE'),
   'a0000000-0000-4000-8000-000000000010', 'a0000000-0000-4000-8000-000000000004',
   now() - interval '1 day', now() - interval '3 hours'),

  ('Pothole repair request - Al Khawaneej Road',
   'Large pothole on the eastbound lane near chainage 4+200. Needs patching before the night shift paving.',
   'Road Construction', 4, 0, 'Not Started', 'UAE', public.location_id_for('Al Khawaneej Road Project', 'UAE'),
   'a0000000-0000-4000-8000-000000000010', null,
   now() - interval '2 days', now() - interval '2 days'),

  ('Excavator hydraulic leak',
   'CAT 320 excavator leaking hydraulic oil from the boom cylinder. Machine parked and tagged out.',
   'Equipment Maintenance', 5, 45, 'In Progress', 'UAE', public.location_id_for('Site Office 1 - Dubai South', 'UAE'),
   'a0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000006',
   now() - interval '4 days', now() - interval '1 day'),

  ('Missing barricades at work zone 3',
   'Two water-filled barriers are missing at the lane closure on work zone 3. Traffic is getting too close to the crew.',
   'Safety Issue', 5, 100, 'Completed', 'UAE', public.location_id_for('Al Khawaneej Road Project', 'UAE'),
   'a0000000-0000-4000-8000-000000000011', 'a0000000-0000-4000-8000-000000000005',
   now() - interval '10 days', now() - interval '9 days'),

  ('Printer jam on 2nd floor',
   'The Canon printer near finance keeps jamming on A4 paper from tray 2.',
   'Hardware Problem', 2, 0, 'Not Started', 'UAE', public.location_id_for('Main Office - Al Quoz', 'UAE'),
   'a0000000-0000-4000-8000-000000000009', null,
   now() - interval '3 hours', now() - interval '3 hours'),

  ('AutoCAD license expired',
   'AutoCAD says my license has expired. I need it to finish the drainage drawings for Monday.',
   'Software Issue', 4, 20, 'In Progress', 'UAE', public.location_id_for('Site Office 1 - Dubai South', 'UAE'),
   'a0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000004',
   now() - interval '3 days', now() - interval '2 days'),

  ('VPN not connecting from Jordan office',
   'FortiClient VPN fails with "credential or SSL VPN configuration is wrong" from the Amman office.',
   'Network Issue', 3, 100, 'Completed', 'Jordan', public.location_id_for('Jordan Office - Amman', 'Jordan'),
   'a0000000-0000-4000-8000-000000000008', 'a0000000-0000-4000-8000-000000000004',
   now() - interval '35 days', now() - interval '33 days'),

  ('Request for second monitor',
   'Requesting a second monitor to work on quantity take-off spreadsheets more efficiently.',
   'Hardware Problem', 1, 0, 'Not Started', 'UAE', public.location_id_for('Main Office - Al Quoz', 'UAE'),
   'a0000000-0000-4000-8000-000000000007', null,
   now() - interval '8 days', now() - interval '8 days'),

  ('Road roller vibration fault',
   'Bomag roller vibration mode cuts out after 10 minutes. Error code E-217 on the display.',
   'Equipment Maintenance', 3, 75, 'In Progress', 'UAE', public.location_id_for('Warsan 3 Site Office', 'UAE'),
   'a0000000-0000-4000-8000-000000000010', 'a0000000-0000-4000-8000-000000000006',
   now() - interval '12 days', now() - interval '2 days'),

  ('Fire extinguishers due for inspection',
   'Twelve extinguishers in the warehouse are past their inspection date.',
   'Safety Issue', 3, 0, 'Not Started', 'UAE', public.location_id_for('Warehouse - Jebel Ali', 'UAE'),
   'a0000000-0000-4000-8000-000000000011', 'a0000000-0000-4000-8000-000000000005',
   now() - interval '5 days', now() - interval '5 days'),

  ('Shared drive access for new hire',
   'Please give the new QS engineer access to \\fileserver\projects\khawaneej.',
   'Software Issue', 2, 100, 'Completed', 'UAE', public.location_id_for('Main Office - Al Quoz', 'UAE'),
   'a0000000-0000-4000-8000-000000000010', 'a0000000-0000-4000-8000-000000000004',
   now() - interval '45 days', now() - interval '44 days'),

  ('Wi-Fi drops in meeting room B',
   'Wi-Fi disconnects during video calls in meeting room B. Other rooms are fine.',
   'Network Issue', 2, 10, 'In Progress', 'UAE', public.location_id_for('Main Office - Al Quoz', 'UAE'),
   'a0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000004',
   now() - interval '7 days', now() - interval '6 days'),

  ('Asphalt plant temperature sensor',
   'Temperature readout on the mixing drum is fluctuating by 20°C. Needs calibration.',
   'Other', 3, 0, 'Not Started', 'UAE', public.location_id_for('Site Office 2 - Hatta Road', 'UAE'),
   'a0000000-0000-4000-8000-000000000005', null,
   now() - interval '1 day', now() - interval '1 day'),

  ('Old ticket from deactivated user',
   'Desk phone not working. (Raised before the employee left the company.)',
   'Hardware Problem', 1, 0, 'Not Started', 'UAE', public.location_id_for('Warehouse - Jebel Ali', 'UAE'),
   'a0000000-0000-4000-8000-000000000012', null,
   now() - interval '60 days', now() - interval '60 days');

-- -----------------------------------------------------------------------------
-- 3. Suppliers (+ bank details, documents)
-- -----------------------------------------------------------------------------
insert into public.suppliers
  (id, company_name, trade_name, contact_name, contact_title, contact_email, contact_phone, contact_mobile,
   address_street, address_city, address_state, address_country, address_po_box,
   trade_number, vat_number, categories, specializations, payment_terms, currency, credit_limit,
   rating, total_orders, total_value, on_time_delivery_rate, quality_rating,
   status, approved_by, approved_date, created_by, created_at, updated_at)
values
  ('b0000000-0000-4000-8000-000000000001', 'Gulf Tech Solutions LLC', 'GulfTech',
   'Rashid Al Marri', 'Account Manager', 'rashid@gulftech.example', '+971 4 000 1101', '+971 50 000 1101',
   'Office 1204, Business Bay Tower', 'Dubai', 'Dubai', 'UAE', 'PO Box 10001',
   'TL-778201', '100200300400003', '{HARDWARE,ACCESSORIES,SOFTWARE}', '{Laptops,Monitors,Microsoft licensing}',
   'NET_30', 'AED', 250000, 4.5, 18, 412500, 94, 4.6,
   'APPROVED', 'a0000000-0000-4000-8000-000000000002', now() - interval '300 days',
   'a0000000-0000-4000-8000-000000000002', now() - interval '310 days', now() - interval '20 days'),

  ('b0000000-0000-4000-8000-000000000002', 'Emirates Heavy Equipment Trading', 'EHET',
   'Suresh Pillai', 'Sales Engineer', 'suresh@ehet.example', '+971 6 000 2202', '+971 55 000 2202',
   'Industrial Area 12', 'Sharjah', 'Sharjah', 'UAE', 'PO Box 20002',
   'TL-445120', '100200300500003', '{EQUIPMENT,MAINTENANCE,VEHICLES}', '{Excavator parts,Hydraulics,Roller servicing}',
   'NET_45', 'AED', 500000, 4.0, 9, 865000, 81, 4.1,
   'APPROVED', 'a0000000-0000-4000-8000-000000000003', now() - interval '280 days',
   'a0000000-0000-4000-8000-000000000003', now() - interval '290 days', now() - interval '40 days'),

  ('b0000000-0000-4000-8000-000000000003', 'Al Noor Safety Supplies', null,
   'Mariam Yousef', 'Sales Coordinator', 'mariam@alnoorsafety.example', '+971 4 000 3303', null,
   'Al Qusais Industrial Area 4', 'Dubai', 'Dubai', 'UAE', 'PO Box 30003',
   'TL-990344', '100200300600003', '{SAFETY_EQUIPMENT,SUPPLIES}', '{PPE,Traffic management,Signage}',
   'NET_30', 'AED', 100000, 4.2, 12, 138900, 90, 4.3,
   'APPROVED', 'a0000000-0000-4000-8000-000000000002', now() - interval '200 days',
   'a0000000-0000-4000-8000-000000000002', now() - interval '210 days', now() - interval '15 days'),

  ('b0000000-0000-4000-8000-000000000004', 'Desert Build Materials FZE', 'DBM',
   'Imran Qureshi', 'Commercial Manager', 'imran@desertbuild.example', '+971 4 000 4404', '+971 52 000 4404',
   'Plot S20112, JAFZA South', 'Dubai', 'Dubai', 'UAE', 'PO Box 40004',
   'FZE-33012', '100200300700003', '{CONSTRUCTION_MATERIALS}', '{Bitumen,Aggregates,Road marking paint}',
   'NET_60', 'AED', 1000000, 3.8, 6, 1240000, 76, 3.9,
   'APPROVED', 'a0000000-0000-4000-8000-000000000003', now() - interval '150 days',
   'a0000000-0000-4000-8000-000000000003', now() - interval '160 days', now() - interval '30 days'),

  ('b0000000-0000-4000-8000-000000000005', 'Office Hub Stationery', null,
   'Linda Fernandes', 'Sales Executive', 'linda@officehub.example', '+971 4 000 5505', null,
   'Al Karama, Street 18', 'Dubai', 'Dubai', 'UAE', null,
   'TL-120055', null, '{OFFICE_SUPPLIES}', '{Stationery,Printer consumables}',
   'COD', 'AED', 0, 3, 0, 0, 0, 0,
   'PENDING', null, null,
   'a0000000-0000-4000-8000-000000000001', now() - interval '5 days', now() - interval '5 days'),

  ('b0000000-0000-4000-8000-000000000006', 'Levant IT Services', null,
   'Yazan Odeh', 'Technical Director', 'yazan@levantit.example', '+962 6 000 6606', '+962 79 000 6606',
   'Mecca Street, Building 45', 'Amman', 'Amman', 'Jordan', 'PO Box 60006',
   'JO-556677', null, '{HARDWARE,SERVICES,SOFTWARE}', '{Networking,Cisco,Structured cabling}',
   'ADVANCE', 'USD', 50000, 4.7, 4, 38600, 100, 4.8,
   'APPROVED', 'a0000000-0000-4000-8000-000000000002', now() - interval '100 days',
   'a0000000-0000-4000-8000-000000000002', now() - interval '110 days', now() - interval '60 days'),

  ('b0000000-0000-4000-8000-000000000007', 'QuickFix Auto Spares', null,
   'Bilal Ahmed', 'Owner', 'bilal@quickfix.example', '+971 6 000 7707', null,
   'Industrial Area 5', 'Sharjah', 'Sharjah', 'UAE', null,
   'TL-660077', null, '{VEHICLES,MAINTENANCE}', '{Tyres,Batteries}',
   'NET_15', 'AED', 20000, 1.5, 3, 14200, 33, 1.8,
   'SUSPENDED', 'a0000000-0000-4000-8000-000000000003', now() - interval '250 days',
   'a0000000-0000-4000-8000-000000000003', now() - interval '260 days', now() - interval '25 days');

insert into public.supplier_bank_details
  (supplier_id, bank_name, account_number, iban, swift_code, account_holder_name)
values
  ('b0000000-0000-4000-8000-000000000001', 'Demo National Bank', '0001000100010', 'AE000000000000000000001', 'DEMOAEAD', 'Gulf Tech Solutions LLC'),
  ('b0000000-0000-4000-8000-000000000002', 'Demo National Bank', '0002000200020', 'AE000000000000000000002', 'DEMOAEAD', 'Emirates Heavy Equipment Trading'),
  ('b0000000-0000-4000-8000-000000000003', 'Demo Islamic Bank',  '0003000300030', 'AE000000000000000000003', 'DEMIAEAD', 'Al Noor Safety Supplies'),
  ('b0000000-0000-4000-8000-000000000004', 'Demo Islamic Bank',  '0004000400040', 'AE000000000000000000004', 'DEMIAEAD', 'Desert Build Materials FZE'),
  ('b0000000-0000-4000-8000-000000000006', 'Demo Bank of Jordan','0006000600060', 'JO00DEMO0000000000000000000006', 'DEMOJOAM', 'Levant IT Services');

insert into public.supplier_documents (supplier_id, document_type, filename, path, upload_date, expiry_date)
values
  ('b0000000-0000-4000-8000-000000000001', 'TRADE_LICENSE',   'gulftech-trade-license.pdf', 'suppliers/b0000000-0000-4000-8000-000000000001/trade-license.pdf', now() - interval '300 days', (current_date + interval '65 days')::date),
  ('b0000000-0000-4000-8000-000000000001', 'VAT_CERTIFICATE', 'gulftech-vat.pdf',           'suppliers/b0000000-0000-4000-8000-000000000001/vat.pdf',           now() - interval '300 days', null),
  ('b0000000-0000-4000-8000-000000000002', 'TRADE_LICENSE',   'ehet-trade-license.pdf',     'suppliers/b0000000-0000-4000-8000-000000000002/trade-license.pdf', now() - interval '280 days', (current_date + interval '20 days')::date),
  ('b0000000-0000-4000-8000-000000000003', 'CERTIFICATIONS',  'alnoor-iso-45001.pdf',       'suppliers/b0000000-0000-4000-8000-000000000003/iso-45001.pdf',     now() - interval '200 days', (current_date + interval '400 days')::date),
  ('b0000000-0000-4000-8000-000000000004', 'TRADE_LICENSE',   'dbm-license.pdf',            'suppliers/b0000000-0000-4000-8000-000000000004/license.pdf',       now() - interval '150 days', (current_date - interval '10 days')::date),
  ('b0000000-0000-4000-8000-000000000005', 'TRADE_LICENSE',   'officehub-license.pdf',      'suppliers/b0000000-0000-4000-8000-000000000005/license.pdf',       now() - interval '5 days',   (current_date + interval '300 days')::date);

-- -----------------------------------------------------------------------------
-- 4. Budgets (+ categories, approval limits)
-- -----------------------------------------------------------------------------
insert into public.budgets
  (id, budget_code, budget_name, description, department, cost_center,
   total_budget, allocated_amount, committed_amount, spent_amount,
   fiscal_year, start_date, end_date, budget_manager, status, created_by)
values
  ('c0000000-0000-4000-8000-000000000001', 'IT-OPEX-2026', 'IT Operating Budget 2026',
   'End-user hardware, licences and network upkeep across all offices.',
   'IT', 'CC-1100', 450000, 40000, 16065, 84990,
   2026, '2026-01-01', '2026-12-31',
   'a0000000-0000-4000-8000-000000000002', 'ACTIVE', 'a0000000-0000-4000-8000-000000000001'),

  ('c0000000-0000-4000-8000-000000000002', 'ENG-CAPEX-2026', 'Engineering Capital Equipment 2026',
   'Survey instruments and site equipment for road projects.',
   'ENGINEERING', 'CC-2100', 1200000, 250000, 0, 310000,
   2026, '2026-01-01', '2026-12-31',
   'a0000000-0000-4000-8000-000000000005', 'ACTIVE', 'a0000000-0000-4000-8000-000000000001'),

  ('c0000000-0000-4000-8000-000000000003', 'OPS-FLEET-2026', 'Operations Fleet Running Costs 2026',
   'Tyres, servicing and spares for light vehicles and pickups.',
   'OPERATIONS', 'CC-3100', 300000, 50000, 0, 142000,
   2026, '2026-01-01', '2026-12-31',
   'a0000000-0000-4000-8000-000000000003', 'ACTIVE', 'a0000000-0000-4000-8000-000000000001'),

  ('c0000000-0000-4000-8000-000000000004', 'SAF-PPE-2026', 'Safety PPE & Traffic Management 2026',
   'PPE for site crews and temporary traffic management equipment.',
   'SAFETY', 'CC-4100', 180000, 20000, 4515, 61200,
   2026, '2026-01-01', '2026-12-31',
   'a0000000-0000-4000-8000-000000000003', 'ACTIVE', 'a0000000-0000-4000-8000-000000000001'),

  ('c0000000-0000-4000-8000-000000000005', 'MNT-SPARES-2027', 'Plant Maintenance Spares 2027',
   'Draft budget for heavy plant spare parts next year.',
   'MAINTENANCE', 'CC-5100', 650000, 0, 0, 0,
   2027, '2027-01-01', '2027-12-31',
   'a0000000-0000-4000-8000-000000000006', 'DRAFT', 'a0000000-0000-4000-8000-000000000001');

insert into public.budget_categories (budget_id, category, allocated_amount, spent_amount)
values
  ('c0000000-0000-4000-8000-000000000001', 'HARDWARE',      250000, 64190),
  ('c0000000-0000-4000-8000-000000000001', 'SOFTWARE',      120000, 12000),
  ('c0000000-0000-4000-8000-000000000001', 'ACCESSORIES',    30000,  2175),
  ('c0000000-0000-4000-8000-000000000001', 'SERVICES',       50000,  6625),
  ('c0000000-0000-4000-8000-000000000002', 'EQUIPMENT',     900000, 310000),
  ('c0000000-0000-4000-8000-000000000002', 'MAINTENANCE',   300000,      0),
  ('c0000000-0000-4000-8000-000000000003', 'VEHICLES',      200000, 112000),
  ('c0000000-0000-4000-8000-000000000003', 'MAINTENANCE',   100000,  30000),
  ('c0000000-0000-4000-8000-000000000004', 'SAFETY_EQUIPMENT', 180000, 61200),
  ('c0000000-0000-4000-8000-000000000005', 'MAINTENANCE',   650000,      0);

insert into public.budget_approval_limits (budget_id, role, max_amount)
select b.id, l.role, l.max_amount
from public.budgets b
cross join (values
  ('SUPERVISOR',  10000),
  ('MANAGER',     50000),
  ('FINANCE',    250000),
  ('DIRECTOR', 99999999)
) as l (role, max_amount);

-- -----------------------------------------------------------------------------
-- 5. Requisitions (+ items, approvals, attachments)
--    staff_name / email_id / department are filled from the requester's
--    profile by the prepare_new_requisition trigger.
-- -----------------------------------------------------------------------------
insert into public.requisitions
  (id, category, sub_category, currency, budget_code, cost_center, requested_by,
   office_location_id, delivery_location_id, status, priority, justification, comments,
   requested_date, required_date, approved_date, completed_date, supplier_id,
   active, created_at, updated_at)
values
  -- R1: completed IT hardware purchase -> PO-1 -> assets
  ('d0000000-0000-4000-8000-000000000001', 'HARDWARE', 'MONITOR', 'AED', 'IT-OPEX-2026', 'CC-1100',
   'a0000000-0000-4000-8000-000000000008', public.location_id_for('Main Office - Al Quoz'), public.location_id_for('IT Store - Main Office'),
   'COMPLETED', 'NORMAL', 'Replace ageing 22" monitors in the estimation team with 27" 4K displays.', null,
   now() - interval '90 days', (current_date - interval '60 days')::date, now() - interval '85 days', now() - interval '62 days',
   'b0000000-0000-4000-8000-000000000001', true, now() - interval '90 days', now() - interval '62 days'),

  -- R2: laptops, PO issued and acknowledged by supplier
  ('d0000000-0000-4000-8000-000000000002', 'HARDWARE', 'COMPUTERS', 'AED', 'OPS-FLEET-2026', 'CC-3100',
   'a0000000-0000-4000-8000-000000000007', public.location_id_for('Main Office - Al Quoz'), null,
   'PO_ISSUED', 'HIGH', 'Laptops for three new operations planners joining next month.', null,
   now() - interval '25 days', (current_date + interval '10 days')::date, now() - interval '18 days', null,
   'b0000000-0000-4000-8000-000000000001', true, now() - interval '25 days', now() - interval '12 days'),

  -- R3: approved survey instrument, waiting for procurement
  ('d0000000-0000-4000-8000-000000000003', 'EQUIPMENT', 'TOOLS', 'AED', 'ENG-CAPEX-2026', 'CC-2100',
   'a0000000-0000-4000-8000-000000000010', public.location_id_for('Warsan 3 Site Office'), public.location_id_for('Warsan 3 Site Office'),
   'APPROVED', 'HIGH', 'Second robotic total station needed to keep up with setting-out on the Warsan 3 package.', null,
   now() - interval '14 days', (current_date + interval '21 days')::date, now() - interval '4 days', null,
   null, true, now() - interval '14 days', now() - interval '4 days'),

  -- R4: PPE, partially delivered
  ('d0000000-0000-4000-8000-000000000004', 'SAFETY_EQUIPMENT', 'CONSUMABLES', 'AED', 'SAF-PPE-2026', 'CC-4100',
   'a0000000-0000-4000-8000-000000000011', public.location_id_for('Warehouse - Jebel Ali'), public.location_id_for('Warehouse - Jebel Ali'),
   'PARTIALLY_DELIVERED', 'URGENT', 'PPE stock for the new night-shift paving crew (100 workers).', null,
   now() - interval '30 days', (current_date - interval '7 days')::date, now() - interval '27 days', null,
   'b0000000-0000-4000-8000-000000000003', true, now() - interval '30 days', now() - interval '6 days'),

  -- R5: software, awaiting finance approval
  ('d0000000-0000-4000-8000-000000000005', 'SOFTWARE', 'OTHER', 'AED', 'IT-OPEX-2026', 'CC-1100',
   'a0000000-0000-4000-8000-000000000009', public.location_id_for('Main Office - Al Quoz'), null,
   'PENDING_FINANCE_APPROVAL', 'NORMAL', 'Five additional accounting software seats for the year-end close.', null,
   now() - interval '9 days', (current_date + interval '20 days')::date, null, null,
   null, true, now() - interval '9 days', now() - interval '2 days'),

  -- R6: accessories, just submitted
  ('d0000000-0000-4000-8000-000000000006', 'ACCESSORIES', 'KEYBOARDS', 'AED', 'IT-OPEX-2026', 'CC-1100',
   'a0000000-0000-4000-8000-000000000008', public.location_id_for('Main Office - Al Quoz'), null,
   'SUBMITTED', 'LOW', 'Spare keyboard and mouse sets for the IT store.', null,
   now() - interval '2 days', (current_date + interval '30 days')::date, null, null,
   null, true, now() - interval '2 days', now() - interval '2 days'),

  -- R7: draft (editable by its requester)
  ('d0000000-0000-4000-8000-000000000007', 'VEHICLES', 'SPARE_PARTS', 'AED', 'OPS-FLEET-2026', 'CC-3100',
   'a0000000-0000-4000-8000-000000000007', public.location_id_for('Site Office 1 - Dubai South'), public.location_id_for('Site Office 1 - Dubai South'),
   'DRAFT', 'NORMAL', 'Replacement all-terrain tyres for two site pickups.', 'Still waiting on a second quotation.',
   now() - interval '1 day', (current_date + interval '14 days')::date, null, null,
   null, true, now() - interval '1 day', now() - interval '1 day'),

  -- R8: construction materials, awaiting manager approval (Engineering)
  ('d0000000-0000-4000-8000-000000000008', 'CONSTRUCTION_MATERIALS', 'CONSUMABLES', 'AED', 'ENG-CAPEX-2026', 'CC-2100',
   'a0000000-0000-4000-8000-000000000005', public.location_id_for('Site Office 1 - Dubai South'), public.location_id_for('Site Office 1 - Dubai South'),
   'PENDING_MANAGER_APPROVAL', 'URGENT', 'Bitumen top-up before the wearing course pour on Section B.', null,
   now() - interval '3 days', (current_date + interval '5 days')::date, null, null,
   'b0000000-0000-4000-8000-000000000004', true, now() - interval '3 days', now() - interval '2 days'),

  -- R9: maintenance spares, awaiting supervisor approval
  ('d0000000-0000-4000-8000-000000000009', 'MAINTENANCE', 'SPARE_PARTS', 'AED', null, 'CC-5100',
   'a0000000-0000-4000-8000-000000000006', public.location_id_for('Site Office 1 - Dubai South'), public.location_id_for('Site Office 1 - Dubai South'),
   'PENDING_SUPERVISOR_APPROVAL', 'HIGH', 'Hydraulic hoses and filters to repair the CAT 320 boom cylinder leak.', null,
   now() - interval '3 days', (current_date + interval '3 days')::date, null, null,
   'b0000000-0000-4000-8000-000000000002', true, now() - interval '3 days', now() - interval '3 days'),

  -- R10: rejected office supplies
  ('d0000000-0000-4000-8000-000000000010', 'OFFICE_SUPPLIES', 'CONSUMABLES', 'AED', null, 'CC-2100',
   'a0000000-0000-4000-8000-000000000010', public.location_id_for('Warsan 3 Site Office'), null,
   'REJECTED', 'LOW', 'Stationery restock for the site office.', null,
   now() - interval '40 days', (current_date - interval '20 days')::date, null, null,
   null, true, now() - interval '40 days', now() - interval '37 days'),

  -- R11: network equipment for Jordan office, completed -> PO-4 -> assets
  ('d0000000-0000-4000-8000-000000000011', 'HARDWARE', 'NETWORK_EQUIPMENT', 'USD', 'IT-OPEX-2026', 'CC-1100',
   'a0000000-0000-4000-8000-000000000008', public.location_id_for('Jordan Office - Amman'), public.location_id_for('Jordan Office - Amman'),
   'COMPLETED', 'HIGH', 'Replace end-of-life switch and add Wi-Fi coverage in the Amman office.', null,
   now() - interval '70 days', (current_date - interval '40 days')::date, now() - interval '66 days', now() - interval '45 days',
   'b0000000-0000-4000-8000-000000000006', true, now() - interval '70 days', now() - interval '45 days'),

  -- R12: cancelled by requester
  ('d0000000-0000-4000-8000-000000000012', 'ACCESSORIES', 'CABLES', 'AED', null, 'CC-3100',
   'a0000000-0000-4000-8000-000000000007', public.location_id_for('Main Office - Al Quoz'), null,
   'CANCELLED', 'LOW', 'HDMI cables for meeting rooms.', 'Cancelled: found spares in the IT store.',
   now() - interval '50 days', (current_date - interval '35 days')::date, null, null,
   null, true, now() - interval '50 days', now() - interval '49 days');

insert into public.requisition_items
  (requisition_id, line_no, description, quantity, unit_price, specifications, brand, model, part_number)
values
  ('d0000000-0000-4000-8000-000000000001', 1, '27" 4K USB-C monitor', 10, 1150, '3840x2160, IPS, USB-C 90W', 'Dell', 'P2723QE', 'DELL-P2723QE'),

  ('d0000000-0000-4000-8000-000000000002', 1, '14" business laptop', 3, 5200, 'Core Ultra 7, 32GB RAM, 1TB SSD', 'HP', 'EliteBook 840 G11', null),
  ('d0000000-0000-4000-8000-000000000002', 2, 'USB-C docking station', 3, 650, null, 'HP', 'USB-C Dock G5', null),

  ('d0000000-0000-4000-8000-000000000003', 1, 'Robotic total station with controller', 1, 48500, '1" accuracy, long-range EDM', 'Leica', 'TS16 R500', null),

  ('d0000000-0000-4000-8000-000000000004', 1, 'Safety helmet, white, with chin strap', 100, 45, 'EN 397', null, null, null),
  ('d0000000-0000-4000-8000-000000000004', 2, 'Hi-vis vest, class 2', 100, 25, 'EN ISO 20471', null, null, null),
  ('d0000000-0000-4000-8000-000000000004', 3, 'Cut-resistant gloves (pair)', 200, 12, 'EN 388 level C', null, null, null),

  ('d0000000-0000-4000-8000-000000000005', 1, 'Accounting software annual seat', 5, 2400, 'Cloud edition, 12 months', null, null, null),

  ('d0000000-0000-4000-8000-000000000006', 1, 'Wireless keyboard and mouse set', 15, 145, 'Arabic/English layout', 'Logitech', 'MK540', null),

  ('d0000000-0000-4000-8000-000000000007', 1, 'All-terrain tyre 265/65 R17', 8, 650, null, null, null, null),

  ('d0000000-0000-4000-8000-000000000008', 1, 'Bitumen 60/70 (200 L drum)', 120, 410, 'Penetration grade 60/70', null, null, null),
  ('d0000000-0000-4000-8000-000000000008', 2, 'Bitumen emulsion tack coat (200 L drum)', 20, 380, 'SS-1h', null, null, null),

  ('d0000000-0000-4000-8000-000000000009', 1, 'Hydraulic hose assembly, boom cylinder', 2, 1850, null, 'Caterpillar', null, '245-6789'),
  ('d0000000-0000-4000-8000-000000000009', 2, 'Hydraulic return filter', 4, 320, null, 'Caterpillar', null, '1R-0741'),

  ('d0000000-0000-4000-8000-000000000010', 1, 'A4 copier paper (box of 5 reams)', 40, 95, null, null, null, null),
  ('d0000000-0000-4000-8000-000000000010', 2, 'Assorted stationery pack', 10, 120, null, null, null, null),

  ('d0000000-0000-4000-8000-000000000011', 1, '48-port PoE+ managed switch', 1, 4200, null, 'Cisco', 'C9200L-48P-4G', 'C9200L-48P-4G-E'),
  ('d0000000-0000-4000-8000-000000000011', 2, 'Wi-Fi 6 access point', 4, 610, null, 'Cisco', 'CW9162I', 'CW9162I-MR'),

  ('d0000000-0000-4000-8000-000000000012', 1, 'HDMI 2.1 cable, 3 m', 12, 35, null, null, null, null);

insert into public.requisition_approvals
  (requisition_id, approved_by, role, level, action, comments, approval_date)
values
  ('d0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000004', 'SUPERVISOR', 1, 'APPROVED', 'Monitors confirmed end-of-life.', now() - interval '88 days'),
  ('d0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000002', 'MANAGER',    2, 'APPROVED', 'Within IT budget.',               now() - interval '85 days'),

  ('d0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000003', 'SUPERVISOR', 1, 'APPROVED', null,                              now() - interval '22 days'),
  ('d0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000002', 'MANAGER',    2, 'APPROVED', 'Approved for new joiners.',       now() - interval '18 days'),

  ('d0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000005', 'SUPERVISOR', 1, 'APPROVED', 'Needed for setting-out progress.', now() - interval '12 days'),
  ('d0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000003', 'MANAGER',    2, 'APPROVED', null,                              now() - interval '8 days'),
  ('d0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000001', 'FINANCE',    3, 'APPROVED', 'Charge to ENG-CAPEX-2026.',       now() - interval '4 days'),

  ('d0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000003', 'MANAGER',    1, 'APPROVED', 'Urgent - approve.',               now() - interval '27 days'),

  ('d0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000004', 'SUPERVISOR', 1, 'APPROVED', null,                              now() - interval '7 days'),
  ('d0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000002', 'MANAGER',    2, 'APPROVED', 'Forwarding to finance.',          now() - interval '2 days'),

  ('d0000000-0000-4000-8000-000000000008', 'a0000000-0000-4000-8000-000000000005', 'SUPERVISOR', 1, 'APPROVED', 'Quantities checked against the pour schedule.', now() - interval '2 days'),

  ('d0000000-0000-4000-8000-000000000010', 'a0000000-0000-4000-8000-000000000003', 'MANAGER',    1, 'REJECTED', 'Use the central stationery contract instead.', now() - interval '37 days'),

  ('d0000000-0000-4000-8000-000000000011', 'a0000000-0000-4000-8000-000000000004', 'SUPERVISOR', 1, 'APPROVED', null,                              now() - interval '68 days'),
  ('d0000000-0000-4000-8000-000000000011', 'a0000000-0000-4000-8000-000000000002', 'MANAGER',    2, 'APPROVED', 'Switch is out of vendor support.', now() - interval '66 days');

-- Approvals also go into the history log (creation rows come from the trigger).
insert into public.requisition_history (requisition_id, action, performed_by, details, new_values, created_at)
select a.requisition_id,
       a.action::text,
       a.approved_by,
       concat_ws(' - ', a.role || ' level ' || a.level, a.comments),
       jsonb_build_object('action', a.action, 'level', a.level),
       a.approval_date
from public.requisition_approvals a;

insert into public.requisition_attachments
  (requisition_id, filename, original_name, path, mimetype, size, uploaded_by, upload_date)
values
  ('d0000000-0000-4000-8000-000000000003', 'quote-leica-ts16.pdf', 'Leica TS16 quotation.pdf',
   'requisitions/d0000000-0000-4000-8000-000000000003/quote-leica-ts16.pdf', 'application/pdf', 284311,
   'a0000000-0000-4000-8000-000000000010', now() - interval '14 days'),
  ('d0000000-0000-4000-8000-000000000008', 'bitumen-quotation.pdf', 'DBM quotation Q-2231.pdf',
   'requisitions/d0000000-0000-4000-8000-000000000008/bitumen-quotation.pdf', 'application/pdf', 120554,
   'a0000000-0000-4000-8000-000000000005', now() - interval '3 days'),
  ('d0000000-0000-4000-8000-000000000009', 'boom-leak-photo.jpg', 'IMG_4471.jpg',
   'requisitions/d0000000-0000-4000-8000-000000000009/boom-leak-photo.jpg', 'image/jpeg', 2311870,
   'a0000000-0000-4000-8000-000000000006', now() - interval '3 days');

-- -----------------------------------------------------------------------------
-- 6. Purchase orders (+ items, deliveries, invoices, attachments)
--    subtotal / VAT / total are worked out by triggers.
-- -----------------------------------------------------------------------------
insert into public.purchase_orders
  (id, requisition_id, supplier_id, vat_rate, currency, payment_terms, delivery_terms, warranty_period,
   po_date, expected_delivery_date, actual_delivery_date,
   delivery_location_id, delivery_street, delivery_city, delivery_contact_person, delivery_phone,
   status, approved_by, approval_date, comments, created_by, created_at, updated_at)
values
  ('e0000000-0000-4000-8000-000000000001', 'd0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001',
   5, 'AED', 'NET_30', 'DDP Main Office', '3 years on-site',
   (current_date - interval '84 days')::date, (current_date - interval '70 days')::date, (current_date - interval '68 days')::date,
   public.location_id_for('Main Office - Al Quoz'), 'Al Quoz Industrial Area 3', 'Dubai', 'Ahmed Saeed', '+971 4 000 9001',
   'COMPLETED', 'a0000000-0000-4000-8000-000000000002', now() - interval '84 days', 'Negotiated AED 50/unit discount.',
   'a0000000-0000-4000-8000-000000000002', now() - interval '84 days', now() - interval '62 days'),

  ('e0000000-0000-4000-8000-000000000002', 'd0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000001',
   5, 'AED', 'NET_30', 'DDP Main Office', '3 years next business day',
   (current_date - interval '15 days')::date, (current_date + interval '5 days')::date, null,
   public.location_id_for('Main Office - Al Quoz'), 'Al Quoz Industrial Area 3', 'Dubai', 'Regular User', '+971 4 000 9002',
   'ACKNOWLEDGED', 'a0000000-0000-4000-8000-000000000002', now() - interval '15 days', null,
   'a0000000-0000-4000-8000-000000000002', now() - interval '15 days', now() - interval '12 days'),

  ('e0000000-0000-4000-8000-000000000003', 'd0000000-0000-4000-8000-000000000004', 'b0000000-0000-4000-8000-000000000003',
   5, 'AED', 'NET_30', 'Delivered to warehouse', null,
   (current_date - interval '26 days')::date, (current_date - interval '12 days')::date, null,
   public.location_id_for('Warehouse - Jebel Ali'), 'Jebel Ali Industrial Area 1', 'Dubai', 'Sara Khalil', '+971 4 000 9003',
   'PARTIALLY_DELIVERED', 'a0000000-0000-4000-8000-000000000003', now() - interval '26 days', 'Gloves back-ordered by supplier.',
   'a0000000-0000-4000-8000-000000000003', now() - interval '26 days', now() - interval '6 days'),

  ('e0000000-0000-4000-8000-000000000004', 'd0000000-0000-4000-8000-000000000011', 'b0000000-0000-4000-8000-000000000006',
   16, 'USD', 'ADVANCE', 'Installed and configured on site', '1 year + Cisco SmartNet',
   (current_date - interval '64 days')::date, (current_date - interval '50 days')::date, (current_date - interval '48 days')::date,
   public.location_id_for('Jordan Office - Amman'), 'Mecca Street', 'Amman', 'Ahmed Saeed', '+962 6 000 9004',
   'COMPLETED', 'a0000000-0000-4000-8000-000000000002', now() - interval '64 days', 'Includes installation.',
   'a0000000-0000-4000-8000-000000000002', now() - interval '64 days', now() - interval '45 days');

insert into public.purchase_order_items
  (id, purchase_order_id, line_no, description, quantity, unit_price, delivered_quantity, specifications, part_number)
values
  ('f0000000-0000-4000-8000-000000000001', 'e0000000-0000-4000-8000-000000000001', 1, 'Dell P2723QE 27" 4K USB-C monitor', 10, 1100, 10, null, 'DELL-P2723QE'),

  ('f0000000-0000-4000-8000-000000000002', 'e0000000-0000-4000-8000-000000000002', 1, 'HP EliteBook 840 G11', 3, 5100, 0, 'Core Ultra 7, 32GB, 1TB', null),
  ('f0000000-0000-4000-8000-000000000003', 'e0000000-0000-4000-8000-000000000002', 2, 'HP USB-C Dock G5',      3,  620, 0, null, null),

  ('f0000000-0000-4000-8000-000000000004', 'e0000000-0000-4000-8000-000000000003', 1, 'Safety helmet, white',        100, 43, 100, 'EN 397', null),
  ('f0000000-0000-4000-8000-000000000005', 'e0000000-0000-4000-8000-000000000003', 2, 'Hi-vis vest, class 2',        100, 24,  60, 'EN ISO 20471', null),
  ('f0000000-0000-4000-8000-000000000006', 'e0000000-0000-4000-8000-000000000003', 3, 'Cut-resistant gloves (pair)', 200, 11,   0, 'EN 388 level C', null),

  ('f0000000-0000-4000-8000-000000000007', 'e0000000-0000-4000-8000-000000000004', 1, 'Cisco C9200L-48P-4G switch', 1, 1150, 1, null, 'C9200L-48P-4G-E'),
  ('f0000000-0000-4000-8000-000000000008', 'e0000000-0000-4000-8000-000000000004', 2, 'Cisco CW9162I access point', 4,  165, 4, null, 'CW9162I-MR');

insert into public.purchase_order_deliveries
  (id, purchase_order_id, delivery_date, received_by, delivery_note, signature)
values
  ('f1000000-0000-4000-8000-000000000001', 'e0000000-0000-4000-8000-000000000001', now() - interval '68 days', 'a0000000-0000-4000-8000-000000000008', 'DN-GT-55120', 'A. Saeed'),
  ('f1000000-0000-4000-8000-000000000002', 'e0000000-0000-4000-8000-000000000003', now() - interval '12 days', 'a0000000-0000-4000-8000-000000000011', 'DN-ANS-8812', 'S. Khalil'),
  ('f1000000-0000-4000-8000-000000000003', 'e0000000-0000-4000-8000-000000000003', now() - interval '6 days',  'a0000000-0000-4000-8000-000000000011', 'DN-ANS-8890', 'S. Khalil'),
  ('f1000000-0000-4000-8000-000000000004', 'e0000000-0000-4000-8000-000000000004', now() - interval '48 days', 'a0000000-0000-4000-8000-000000000008', 'DN-LIT-0193', 'A. Saeed');

insert into public.purchase_order_delivery_items
  (delivery_id, po_item_id, description, quantity_delivered, condition, notes)
values
  ('f1000000-0000-4000-8000-000000000001', 'f0000000-0000-4000-8000-000000000001', 'Dell P2723QE monitor', 10, 'GOOD', null),
  ('f1000000-0000-4000-8000-000000000002', 'f0000000-0000-4000-8000-000000000004', 'Safety helmet, white', 100, 'GOOD', null),
  ('f1000000-0000-4000-8000-000000000002', 'f0000000-0000-4000-8000-000000000005', 'Hi-vis vest, class 2', 40, 'GOOD', null),
  ('f1000000-0000-4000-8000-000000000003', 'f0000000-0000-4000-8000-000000000005', 'Hi-vis vest, class 2', 20, 'DAMAGED', '5 vests torn in packaging; replacement requested.'),
  ('f1000000-0000-4000-8000-000000000004', 'f0000000-0000-4000-8000-000000000007', 'Cisco switch', 1, 'GOOD', null),
  ('f1000000-0000-4000-8000-000000000004', 'f0000000-0000-4000-8000-000000000008', 'Cisco access point', 4, 'GOOD', null);

insert into public.purchase_order_invoices
  (purchase_order_id, invoice_number, invoice_date, amount, status, paid_date)
values
  ('e0000000-0000-4000-8000-000000000001', 'INV-GT-20931', (current_date - interval '67 days')::date, 11550.00, 'PAID',    (current_date - interval '40 days')::date),
  ('e0000000-0000-4000-8000-000000000003', 'INV-ANS-4410', (current_date - interval '11 days')::date,  6027.00, 'PENDING', null),
  ('e0000000-0000-4000-8000-000000000004', 'INV-LIT-0077', (current_date - interval '64 days')::date,  2099.60, 'PAID',    (current_date - interval '64 days')::date);

insert into public.purchase_order_attachments (purchase_order_id, filename, path, attachment_type, upload_date)
values
  ('e0000000-0000-4000-8000-000000000001', 'PO-signed.pdf',     'purchase-orders/e0000000-0000-4000-8000-000000000001/po-signed.pdf',     'PO_DOCUMENT',   now() - interval '84 days'),
  ('e0000000-0000-4000-8000-000000000001', 'DN-GT-55120.pdf',   'purchase-orders/e0000000-0000-4000-8000-000000000001/dn-gt-55120.pdf',   'DELIVERY_NOTE', now() - interval '68 days'),
  ('e0000000-0000-4000-8000-000000000003', 'INV-ANS-4410.pdf',  'purchase-orders/e0000000-0000-4000-8000-000000000003/inv-ans-4410.pdf',  'INVOICE',       now() - interval '11 days');

-- Copy the generated PO numbers back onto their requisitions (LPO = PO number).
update public.requisitions r
set lpo_number = po.po_number,
    purchase_order_number = po.po_number,
    delivery_date = po.actual_delivery_date
from public.purchase_orders po
where po.requisition_id = r.id;

-- -----------------------------------------------------------------------------
-- 7. Assets
--    Assets from R1 / R11 link to their requisition and PO. The rest predate
--    the system and carry legacy requisition / LPO references.
-- -----------------------------------------------------------------------------

-- Monitors from PO-1 (R1)
insert into public.assets
  (category, sub_category, requisition_no, lpo, requisition_id, purchase_order_id,
   asset_status, asset_price, brand, asset_model, serial_number, purchase_date, warranty_expiry,
   location_id, department, depreciation_rate, assigned_to, assigned_by, assigned_date,
   created_by, created_at, updated_at)
select
  'IT_EQUIPMENT', 'Monitor', r.requisition_number, po.po_number, r.id, po.id,
  'ACTIVE', 1100, 'Dell', 'P2723QE', 'CN-0P27Q-' || lpad(m.n::text, 4, '0'),
  (current_date - interval '68 days')::date, (current_date - interval '68 days' + interval '3 years')::date,
  public.location_id_for(m.location), m.department::public.department, 20, m.assigned_to,
  case when m.assigned_to is not null then 'a0000000-0000-4000-8000-000000000004'::uuid end,
  case when m.assigned_to is not null then now() - interval '66 days' end,
  'a0000000-0000-4000-8000-000000000004', now() - interval '67 days' + (m.n || ' minutes')::interval, now() - interval '66 days'
from public.requisitions r
join public.purchase_orders po on po.requisition_id = r.id
cross join (values
  (1, 'Main Office - Al Quoz', 'IT',                 'a0000000-0000-4000-8000-000000000008'::uuid),
  (2, 'Main Office - Al Quoz', 'OPERATIONS',         'a0000000-0000-4000-8000-000000000007'::uuid),
  (3, 'Main Office - Al Quoz', 'FINANCE',            'a0000000-0000-4000-8000-000000000009'::uuid),
  (4, 'Main Office - Al Quoz', 'PROJECT_MANAGEMENT', 'a0000000-0000-4000-8000-000000000010'::uuid),
  (5, 'IT Store - Main Office','IT',                 null::uuid)
) as m (n, location, department, assigned_to)
where r.id = 'd0000000-0000-4000-8000-000000000001';

-- Network gear from PO-4 (R11)
insert into public.assets
  (category, sub_category, requisition_no, lpo, requisition_id, purchase_order_id,
   asset_status, asset_price, brand, asset_model, serial_number, purchase_date, warranty_expiry,
   location_id, department, depreciation_rate, comments, created_by, created_at, updated_at)
select
  'IT_EQUIPMENT', n.sub_category, r.requisition_number, po.po_number, r.id, po.id,
  'ACTIVE', n.price, 'Cisco', n.model, n.serial,
  (current_date - interval '48 days')::date, (current_date - interval '48 days' + interval '1 year')::date,
  public.location_id_for(split_part(n.location, ',', 1)), 'IT', 20, n.comments,
  'a0000000-0000-4000-8000-000000000004', now() - interval '47 days' + (n.ord || ' minutes')::interval, now() - interval '47 days'
from public.requisitions r
join public.purchase_orders po on po.requisition_id = r.id
cross join (values
  (1, 'Network Switch', 'C9200L-48P-4G', 'JAE2611A1B2', 4220.00, 'Jordan Office - Amman, Server Room', 'Price converted from USD 1,150.'),
  (2, 'Access Point',   'CW9162I',       'FJC2722B001',  606.00, 'Jordan Office - Amman, Reception',   null),
  (3, 'Access Point',   'CW9162I',       'FJC2722B002',  606.00, 'Jordan Office - Amman, Open Plan',   null)
) as n (ord, sub_category, model, serial, price, location, comments)
where r.id = 'd0000000-0000-4000-8000-000000000011';

-- Legacy and plant assets
insert into public.assets
  (category, sub_category, requisition_no, lpo, asset_status, asset_price, comments,
   brand, asset_model, serial_number, purchase_date, warranty_expiry,
   location_id, department, depreciation_rate, assigned_to, assigned_by, assigned_date,
   active, created_by, created_at, updated_at)
values
  ('CONSTRUCTION_EQUIPMENT', 'Excavator', 'REQ-LEGACY-0042', 'LPO-2023-0310', 'UNDER_MAINTENANCE', 520000,
   'Boom cylinder hydraulic leak - see maintenance ticket and requisition for spares.',
   'Caterpillar', '320 GC', 'CAT0320GCXKT01123', (current_date - interval '3 years')::date, (current_date - interval '1 year')::date,
   public.location_id_for('Site Office 1 - Dubai South'), 'MAINTENANCE', 10, null, null, null,
   true, 'a0000000-0000-4000-8000-000000000001', now() - interval '110 days', now() - interval '4 days'),

  ('MACHINERY', 'Tandem Roller', 'REQ-LEGACY-0057', 'LPO-2023-0388', 'ACTIVE', 285000, null,
   'Bomag', 'BW 161 AD-5', 'BOM161AD5-88412', (current_date - interval '30 months')::date, (current_date - interval '6 months')::date,
   public.location_id_for('Warsan 3 Site Office'), 'MAINTENANCE', 10, null, null, null,
   true, 'a0000000-0000-4000-8000-000000000001', now() - interval '110 days', now() - interval '12 days'),

  ('VEHICLES', 'Pickup', 'REQ-LEGACY-0101', 'LPO-2024-0045', 'ACTIVE', 115000, 'Plate: DXB P 00001 (demo)',
   'Toyota', 'Hilux 2.7 4x4', 'MR0EX3CB000000001', (current_date - interval '22 months')::date, (current_date + interval '14 months')::date,
   public.location_id_for('Site Office 1 - Dubai South'), 'OPERATIONS', 20, 'a0000000-0000-4000-8000-000000000010', 'a0000000-0000-4000-8000-000000000003', now() - interval '100 days',
   true, 'a0000000-0000-4000-8000-000000000003', now() - interval '108 days', now() - interval '100 days'),

  ('VEHICLES', 'Pickup', 'REQ-LEGACY-0101', 'LPO-2024-0045', 'ON_LOAN', 115000, 'On loan to the Hatta Road joint venture until month end.',
   'Toyota', 'Hilux 2.7 4x4', 'MR0EX3CB000000002', (current_date - interval '22 months')::date, (current_date + interval '14 months')::date,
   public.location_id_for('Site Office 2 - Hatta Road'), 'OPERATIONS', 20, null, null, null,
   true, 'a0000000-0000-4000-8000-000000000003', now() - interval '108 days', now() - interval '20 days'),

  ('TOOLS', 'Total Station', 'REQ-LEGACY-0120', 'LPO-2024-0102', 'ACTIVE', 46000, null,
   'Leica', 'TS13', 'LCA-TS13-370021', (current_date - interval '18 months')::date, (current_date + interval '6 months')::date,
   public.location_id_for('Warsan 3 Site Office'), 'ENGINEERING', 15, 'a0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000003', now() - interval '105 days',
   true, 'a0000000-0000-4000-8000-000000000005', now() - interval '106 days', now() - interval '105 days'),

  ('ELECTRICAL_EQUIPMENT', 'Diesel Generator', 'REQ-LEGACY-0133', 'LPO-2024-0150', 'ACTIVE', 78000, '100 kVA, silent canopy',
   'Perkins', '1104A-44TG2', 'PK100KVA-55120', (current_date - interval '16 months')::date, (current_date + interval '8 months')::date,
   public.location_id_for('Site Office 2 - Hatta Road'), 'MAINTENANCE', 12, null, null, null,
   true, 'a0000000-0000-4000-8000-000000000006', now() - interval '104 days', now() - interval '104 days'),

  ('SAFETY_EQUIPMENT', 'Gas Detector', 'REQ-LEGACY-0140', 'LPO-2024-0171', 'ACTIVE', 3200, 'Due for calibration next month.',
   'Draeger', 'X-am 2500', 'ARKL-0442', (current_date - interval '14 months')::date, (current_date + interval '10 months')::date,
   public.location_id_for('Warehouse - Jebel Ali'), 'SAFETY', 20, 'a0000000-0000-4000-8000-000000000011', 'a0000000-0000-4000-8000-000000000001', now() - interval '103 days',
   true, 'a0000000-0000-4000-8000-000000000001', now() - interval '103 days', now() - interval '103 days'),

  ('OFFICE_FURNITURE', 'Desk', 'REQ-LEGACY-0009', 'LPO-2022-0021', 'ACTIVE', 1850, 'Height-adjustable desk',
   null, null, null, (current_date - interval '4 years')::date, null,
   public.location_id_for('Main Office - Al Quoz'), 'FINANCE', 10, 'a0000000-0000-4000-8000-000000000009', 'a0000000-0000-4000-8000-000000000001', now() - interval '102 days',
   true, 'a0000000-0000-4000-8000-000000000001', now() - interval '102 days', now() - interval '102 days'),

  ('IT_EQUIPMENT', 'Laptop', 'REQ-LEGACY-0150', 'LPO-2024-0199', 'ACTIVE', 5400, null,
   'Lenovo', 'ThinkPad T14 Gen 4', 'PF-4R2X91', (current_date - interval '13 months')::date, (current_date + interval '23 months')::date,
   public.location_id_for('Main Office - Al Quoz'), 'IT', 25, 'a0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000002', now() - interval '101 days',
   true, 'a0000000-0000-4000-8000-000000000002', now() - interval '101 days', now() - interval '101 days'),

  ('IT_EQUIPMENT', 'Laptop', 'REQ-LEGACY-0150', 'LPO-2024-0199', 'ACTIVE', 5400, null,
   'Lenovo', 'ThinkPad T14 Gen 4', 'PF-4R2X92', (current_date - interval '13 months')::date, (current_date + interval '23 months')::date,
   public.location_id_for('Main Office - Al Quoz'), 'OPERATIONS', 25, 'a0000000-0000-4000-8000-000000000007', 'a0000000-0000-4000-8000-000000000002', now() - interval '101 days',
   true, 'a0000000-0000-4000-8000-000000000002', now() - interval '101 days', now() - interval '6 days'),

  ('IT_EQUIPMENT', 'Laptop', 'REQ-LEGACY-0098', 'LPO-2023-0402', 'DAMAGED', 4900, 'Screen cracked on site; awaiting repair quote.',
   'Lenovo', 'ThinkPad T14 Gen 3', 'PF-3K8Z11', (current_date - interval '28 months')::date, (current_date - interval '4 months')::date,
   public.location_id_for('Warsan 3 Site Office'), 'PROJECT_MANAGEMENT', 25, 'a0000000-0000-4000-8000-000000000010', 'a0000000-0000-4000-8000-000000000002', now() - interval '100 days',
   true, 'a0000000-0000-4000-8000-000000000002', now() - interval '100 days', now() - interval '9 days'),

  ('IT_EQUIPMENT', 'Tablet', 'REQ-LEGACY-0077', 'LPO-2023-0255', 'LOST', 2600, 'Reported lost at Al Khawaneej site.',
   'Samsung', 'Galaxy Tab Active4 Pro', 'R52T30ABCDE', (current_date - interval '26 months')::date, (current_date - interval '2 months')::date,
   public.location_id_for('Al Khawaneej Road Project'), 'ENGINEERING', 25, null, null, null,
   true, 'a0000000-0000-4000-8000-000000000005', now() - interval '99 days', now() - interval '30 days'),

  ('IT_EQUIPMENT', 'Desktop', 'REQ-LEGACY-0003', 'LPO-2020-0011', 'RETIRED', 3800, 'Replaced by laptop; kept for spare parts.',
   'HP', 'ProDesk 600 G5', 'CZC0000123', (current_date - interval '6 years')::date, (current_date - interval '3 years')::date,
   public.location_id_for('IT Store - Main Office'), 'IT', 25, null, null, null,
   true, 'a0000000-0000-4000-8000-000000000004', now() - interval '98 days', now() - interval '50 days'),

  ('IT_EQUIPMENT', 'Printer', 'REQ-LEGACY-0001', 'LPO-2019-0004', 'DISPOSED', 2200, 'Disposed via e-waste vendor.',
   'Canon', 'imageRUNNER 2425', 'CNR2425-0001', (current_date - interval '7 years')::date, null,
   public.location_id_for('Main Office - Al Quoz'), 'ADMINISTRATION', 20, null, null, null,
   false, 'a0000000-0000-4000-8000-000000000001', now() - interval '97 days', now() - interval '90 days');

-- Keep the stored current_value in step with straight-line depreciation.
update public.assets a
set current_value = public.depreciated_value(a);

alter table public.profiles enable trigger profiles_set_updated_at;
alter table public.requisitions enable trigger requisitions_set_updated_at;
alter table public.purchase_orders enable trigger purchase_orders_set_updated_at;
alter table public.assets enable trigger assets_set_updated_at;
