/**
 * Converts between Supabase rows (snake_case columns, uuid `id`) and the
 * shapes the UI was built around with MongoDB (camelCase fields, `_id`, and
 * related users as `{ _id, name, email }` objects).
 */
import { IUser } from "../types";

type Row = Record<string, any>;

export interface PersonRef {
  _id: string;
  name: string;
  email: string;
  department?: string | null;
}

// ---------------------------------------------------------------------------
// Select strings: embed the related profiles under their own aliases.
// ---------------------------------------------------------------------------
const PERSON = "id, name, email, department";
const SITE = "id, name";

export const TICKET_SELECT = `*,
  creator:profiles!tickets_created_by_fkey(${PERSON}),
  assignee:profiles!tickets_assigned_to_fkey(${PERSON}),
  site:locations!tickets_location_id_fkey(${SITE})`;

export const ASSET_SELECT = `*, depreciated_value,
  creator:profiles!assets_created_by_fkey(${PERSON}),
  assignee:profiles!assets_assigned_to_fkey(${PERSON}),
  assigner:profiles!assets_assigned_by_fkey(${PERSON}),
  updater:profiles!assets_last_updated_by_fkey(${PERSON}),
  employee:employees!assets_employee_id_fkey(id, full_name, employee_code),
  site:locations!assets_location_id_fkey(${SITE})`;

export const ASSET_TYPE_SELECT = "id, name, category, active, sort_order, field_rules, assets(count)";

export const ASSET_MOVE_SELECT = `id, asset_id, holder_name, employee_code, employee_id, location_id, notes,
  started_on, ended_on, is_current, source_row_id, created_at,
  recorder:profiles!asset_assignments_created_by_fkey(id, name),
  site:locations!asset_assignments_location_id_fkey(${SITE})`;

export const EMPLOYEE_SELECT = `id, employee_code, full_name, other_names, designation, location, location_id,
  is_shared, profile_id, active, notes, created_at, updated_at,
  login_name, login_email, asset_count, licence_count`;

export const REQUISITION_SELECT = `*,
  requester:profiles!requisitions_requested_by_fkey(${PERSON}),
  items:requisition_items(*),
  office_site:locations!requisitions_office_location_id_fkey(${SITE}),
  delivery_site:locations!requisitions_delivery_location_id_fkey(${SITE})`;

export const REQUISITION_DETAIL_SELECT = `${REQUISITION_SELECT},
  approvals:requisition_approvals(*, approver:profiles!requisition_approvals_approved_by_fkey(${PERSON})),
  history:requisition_history(*, performer:profiles!requisition_history_performed_by_fkey(${PERSON})),
  attachments:requisition_attachments(*)`;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
function person(embedded: Row | null | undefined, id?: string | null) {
  if (embedded) {
    return {
      _id: embedded.id,
      name: embedded.name,
      email: embedded.email,
      department: embedded.department,
    } as PersonRef;
  }
  return id ?? undefined;
}

/** "" and undefined become null, so optional columns are cleared properly. */
function blankToNull(value: any) {
  return value === "" || value === undefined ? null : value;
}

/**
 * Copies only the keys present in `input`, renaming camelCase -> snake_case.
 * Fields the caller did not send are left out, so PUT acts as a partial update.
 */
function pick(input: Row, fields: Record<string, string>, nullable: string[] = []) {
  const out: Row = {};
  for (const [camel, snake] of Object.entries(fields)) {
    if (!(camel in input)) continue;
    out[snake] = nullable.includes(camel) ? blankToNull(input[camel]) : input[camel];
  }
  return out;
}

// ---------------------------------------------------------------------------
// Users
// ---------------------------------------------------------------------------
export function toUser(p: Row): IUser {
  return {
    _id: p.id,
    id: p.id,
    name: p.name,
    email: p.email,
    role: p.role,
    department: p.department ?? undefined,
    active: p.active,
    createdAt: p.created_at,
    updatedAt: p.updated_at,
  };
}

// ---------------------------------------------------------------------------
// Tickets
// ---------------------------------------------------------------------------
export function toTicket(r: Row) {
  return {
    _id: r.id,
    title: r.title,
    description: r.description,
    category: r.category,
    priority: r.priority,
    progress: r.progress,
    status: r.status,
    country: r.country,
    location: r.site?.name ?? "",
    locationId: r.location_id ?? null,
    createdBy: person(r.creator, r.created_by),
    assignedTo: person(r.assignee, r.assigned_to),
    active: r.active,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

export function ticketInput(input: Row) {
  return pick(
    input,
    {
      title: "title",
      description: "description",
      category: "category",
      priority: "priority",
      progress: "progress",
      status: "status",
      country: "country",
      locationId: "location_id",
      assignedTo: "assigned_to",
      active: "active",
    },
    ["assignedTo"]
  );
}

// ---------------------------------------------------------------------------
// Assets
// ---------------------------------------------------------------------------
export function toAsset(r: Row) {
  return {
    _id: r.id,
    assetNumber: r.asset_number,
    assetTag: r.asset_tag ?? "",
    secondaryAssetTag: r.secondary_asset_tag ?? "",
    category: r.category,
    subCategory: r.sub_category ?? "",
    assetTypeId: r.asset_type_id ?? null,
    requisitionNo: r.requisition_no,
    lpo: r.lpo,
    requisitionId: r.requisition_id,
    purchaseOrderId: r.purchase_order_id,
    assetStatus: r.asset_status,
    assetPrice: r.asset_price == null ? null : Number(r.asset_price),
    comments: r.comments ?? "",
    isAssigned: r.is_assigned,
    // The directory record wins, so renaming a person shows on every device.
    holderName: r.employee?.full_name ?? r.holder_name ?? "",
    holderEmployeeCode: r.employee?.employee_code ?? r.holder_employee_code ?? "",
    employeeId: r.employee_id ?? null,
    assignedTo: person(r.assignee, r.assigned_to),
    assignedDate: r.assigned_date,
    assignedBy: person(r.assigner, r.assigned_by),
    brand: r.brand ?? "",
    assetModel: r.asset_model ?? "",
    serialNumber: r.serial_number ?? "",
    imei: r.imei ?? "",
    processor: r.processor ?? "",
    storage: r.storage ?? "",
    memory: r.memory ?? "",
    ipAddress: r.ip_address ?? "",
    simNumber: r.sim_number ?? "",
    ownership: r.ownership,
    suppliedVia: r.supplied_via ?? "",
    purchaseDate: r.purchase_date,
    warrantyExpiry: r.warranty_expiry,
    location: r.site?.name ?? "",
    locationId: r.location_id ?? null,
    department: r.department,
    depreciationRate: Number(r.depreciation_rate),
    // Live straight-line value; falls back to the stored value.
    currentValue: (() => {
      const v = r.depreciated_value ?? r.current_value ?? r.asset_price;
      return v == null ? null : Number(v);
    })(),
    createdBy: person(r.creator, r.created_by),
    lastUpdatedBy: person(r.updater, r.last_updated_by),
    active: r.active,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

export function assetInput(input: Row) {
  const row = pick(
    input,
    {
      category: "category",
      assetTypeId: "asset_type_id",
      requisitionNo: "requisition_no",
      lpo: "lpo",
      assetStatus: "asset_status",
      assetPrice: "asset_price",
      comments: "comments",
      assignedTo: "assigned_to",
      brand: "brand",
      assetModel: "asset_model",
      serialNumber: "serial_number",
      assetTag: "asset_tag",
      secondaryAssetTag: "secondary_asset_tag",
      processor: "processor",
      storage: "storage",
      memory: "memory",
      imei: "imei",
      ipAddress: "ip_address",
      simNumber: "sim_number",
      ownership: "ownership",
      suppliedVia: "supplied_via",
      holderName: "holder_name",
      holderEmployeeCode: "holder_employee_code",
      employeeId: "employee_id",
      purchaseDate: "purchase_date",
      warrantyExpiry: "warranty_expiry",
      locationId: "location_id",
      department: "department",
      depreciationRate: "depreciation_rate",
      active: "active",
    },
    [
      "assetTypeId",
      "secondaryAssetTag",
      "processor",
      "storage",
      "memory",
      "imei",
      "ipAddress",
      "simNumber",
      "suppliedVia",
      "comments",
      "assignedTo",
      "brand",
      "assetModel",
      "serialNumber",
      "assetTag",
      "holderName",
      "holderEmployeeCode",
      "employeeId",
      "requisitionNo",
      "lpo",
      "locationId",
      "purchaseDate",
      "warrantyExpiry",
    ]
  );

  // Unticking "assigned" clears the assignee; the database trigger then
  // clears is_assigned, assigned_date and assigned_by.
  if (input.isAssigned === false) row.assigned_to = null;

  for (const key of ["asset_price", "depreciation_rate"]) {
    if (key in row && (row[key] === null || Number.isNaN(row[key]))) delete row[key];
  }
  // Enums: blank means "leave as it is" (the type sets the category).
  for (const key of ["ownership", "category"]) {
    if (key in row && !row[key]) delete row[key];
  }
  for (const key of ["imei", "ip_address", "sim_number"]) {
    if (typeof row[key] === "string") row[key] = row[key].replace(/\s+/g, "") || null;
  }

  return row;
}

/** An asset type and the fields it uses; assetCount counts every asset of the type. */
export function toAssetType(r: Row) {
  return {
    _id: r.id,
    name: r.name,
    category: r.category,
    active: r.active,
    sortOrder: r.sort_order,
    fieldRules: (r.field_rules ?? {}) as Record<string, "hidden" | "optional" | "required">,
    assetCount: Number(r.assets?.[0]?.count ?? 0),
  };
}

/** A row of asset_assignments; `asset` is set when the asset was embedded. */
export function toAssetMove(r: Row) {
  return {
    _id: r.id,
    assetId: r.asset_id,
    holderName: r.holder_name ?? "",
    employeeCode: r.employee_code ?? "",
    employeeId: r.employee_id ?? null,
    location: r.site?.name ?? "",
    locationId: r.location_id ?? null,
    notes: r.notes ?? "",
    startedOn: r.started_on,
    endedOn: r.ended_on,
    isCurrent: r.is_current,
    imported: r.source_row_id != null,
    recordedBy: r.recorder ? { _id: r.recorder.id, name: r.recorder.name } : undefined,
    createdAt: r.created_at,
    asset: r.asset
      ? {
          _id: r.asset.id,
          assetNumber: r.asset.asset_number,
          assetTag: r.asset.asset_tag ?? "",
          brand: r.asset.brand ?? "",
          assetModel: r.asset.asset_model ?? "",
          subCategory: r.asset.sub_category ?? "",
          category: r.asset.category,
        }
      : undefined,
  };
}

// ---------------------------------------------------------------------------
// Employees (staff directory)
// ---------------------------------------------------------------------------
export function toEmployee(r: Row) {
  return {
    _id: r.id,
    employeeCode: r.employee_code ?? "",
    fullName: r.full_name,
    otherNames: r.other_names ?? [],
    designation: r.designation ?? "",
    location: r.location ?? "",
    locationId: r.location_id ?? null,
    isShared: r.is_shared,
    profileId: r.profile_id ?? null,
    loginName: r.login_name ?? undefined,
    loginEmail: r.login_email ?? undefined,
    active: r.active,
    notes: r.notes ?? "",
    assetCount: Number(r.asset_count ?? 0),
    licenceCount: Number(r.licence_count ?? 0),
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

/** Fields staff may set; profileId (the login link) is checked by the route. */
export function employeeInput(input: Row) {
  const row = pick(
    input,
    {
      fullName: "full_name",
      employeeCode: "employee_code",
      designation: "designation",
      locationId: "location_id",
      isShared: "is_shared",
      active: "active",
      notes: "notes",
      profileId: "profile_id",
    },
    ["employeeCode", "designation", "locationId", "notes", "profileId"]
  );
  for (const key of ["full_name", "employee_code", "designation", "notes"]) {
    if (typeof row[key] === "string") row[key] = row[key].trim() || (key === "full_name" ? row[key] : null);
  }
  return row;
}

export function toLicence(r: Row) {
  return {
    _id: r.id,
    softwareName: r.software_name ?? "",
    vendor: r.vendor ?? "",
    issuedOn: r.issued_on,
    assetTag: r.asset_tag ?? "",
    assetId: r.asset_id ?? null,
  };
}

// ---------------------------------------------------------------------------
// Requisitions
// ---------------------------------------------------------------------------
export function toRequisitionItem(i: Row) {
  return {
    _id: i.id,
    description: i.description,
    quantity: i.quantity,
    unitPrice: Number(i.unit_price),
    totalPrice: Number(i.total_price),
    specifications: i.specifications ?? "",
    brand: i.brand ?? "",
    model: i.model ?? "",
    partNumber: i.part_number ?? "",
  };
}

export function toRequisition(r: Row) {
  const items = [...(r.items ?? [])].sort((a: Row, b: Row) => a.line_no - b.line_no);

  return {
    _id: r.id,
    requisitionNumber: r.requisition_number,
    lpoNumber: r.lpo_number,
    category: r.category,
    subCategory: r.sub_category,
    items: items.map(toRequisitionItem),
    totalAmount: Number(r.total_amount),
    currency: r.currency,
    budgetCode: r.budget_code,
    costCenter: r.cost_center,
    maintenanceCost: Number(r.maintenance_cost),
    requestedBy: person(r.requester, r.requested_by),
    staffName: r.staff_name,
    emailId: r.email_id,
    department: r.department,
    office: r.office_site?.name ?? "",
    officeLocationId: r.office_location_id ?? null,
    deliveryLocation: r.delivery_site?.name ?? "",
    deliveryLocationId: r.delivery_location_id ?? null,
    status: r.status,
    priority: r.priority,
    comments: r.comments,
    justification: r.justification,
    internalNotes: r.internal_notes,
    requestedDate: r.requested_date,
    requiredDate: r.required_date,
    approvedDate: r.approved_date,
    completedDate: r.completed_date,
    supplier: r.supplier_id,
    purchaseOrderNumber: r.purchase_order_number,
    invoiceNumber: r.invoice_number,
    deliveryDate: r.delivery_date,
    approvals: r.approvals?.map((a: Row) => ({
      _id: a.id,
      approvedBy: person(a.approver, a.approved_by),
      role: a.role,
      level: a.level,
      action: a.action,
      comments: a.comments,
      approvalDate: a.approval_date,
    })),
    history: r.history
      ?.sort((a: Row, b: Row) => a.created_at.localeCompare(b.created_at))
      .map((h: Row) => ({
        _id: h.id,
        action: h.action,
        performedBy: person(h.performer, h.performed_by),
        details: h.details,
        oldValues: h.old_values,
        newValues: h.new_values,
        timestamp: h.created_at,
      })),
    attachments: r.attachments?.map((a: Row) => ({
      _id: a.id,
      filename: a.filename,
      originalName: a.original_name,
      path: a.path,
      mimetype: a.mimetype,
      size: a.size,
      uploadedBy: a.uploaded_by,
      uploadDate: a.upload_date,
    })),
    active: r.active,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

export function requisitionInput(input: Row) {
  return pick(
    input,
    {
      category: "category",
      subCategory: "sub_category",
      officeLocationId: "office_location_id",
      deliveryLocationId: "delivery_location_id",
      priority: "priority",
      status: "status",
      justification: "justification",
      comments: "comments",
      internalNotes: "internal_notes",
      requiredDate: "required_date",
      currency: "currency",
      budgetCode: "budget_code",
      costCenter: "cost_center",
      maintenanceCost: "maintenance_cost",
      department: "department",
      lpoNumber: "lpo_number",
      supplier: "supplier_id",
      purchaseOrderNumber: "purchase_order_number",
      invoiceNumber: "invoice_number",
      deliveryDate: "delivery_date",
      approvedDate: "approved_date",
      completedDate: "completed_date",
      active: "active",
    },
    [
      "subCategory",
      "deliveryLocationId",
      "justification",
      "comments",
      "internalNotes",
      "requiredDate",
      "budgetCode",
      "costCenter",
      "department",
      "lpoNumber",
      "supplier",
      "purchaseOrderNumber",
      "invoiceNumber",
      "deliveryDate",
      "approvedDate",
      "completedDate",
    ]
  );
}

/** Items as the insert_requisition_items() database function expects them. */
export function requisitionItemsInput(items: Row[] | undefined) {
  return (items ?? [])
    .filter((i) => i && String(i.description ?? "").trim() !== "")
    .map((i) => ({
      description: i.description,
      quantity: Number(i.quantity) || 1,
      unit_price: Number(i.unitPrice) || 0,
      specifications: i.specifications ?? null,
      brand: i.brand ?? null,
      model: i.model ?? null,
      part_number: i.partNumber ?? null,
    }));
}
