/**
 * The asset fields an admin can show, hide or require per asset type.
 * Keys match the asset form (camelCase); columns match the database, where
 * asset_types.field_rules stores { column: "hidden" | "optional" | "required" }.
 * The database checks the same column list (asset_field_rules_valid).
 */
export type FieldRule = "hidden" | "optional" | "required";
export type FieldRules = Record<string, FieldRule>;
export type FieldGroup = "identity" | "specs" | "purchase";

export interface AssetFieldDef {
  key: string;
  column: string;
  label: string;
  group: FieldGroup;
  /** Used when a type has no setting for the field. */
  defaultRule: FieldRule;
}

export const FIELD_GROUPS: { id: FieldGroup; label: string }[] = [
  { id: "identity", label: "Identification" },
  { id: "specs", label: "Specs and connectivity" },
  { id: "purchase", label: "Purchase and value" },
];

export const ASSET_FIELDS: AssetFieldDef[] = [
  { key: "brand", column: "brand", label: "Brand", group: "identity", defaultRule: "optional" },
  { key: "assetModel", column: "asset_model", label: "Model", group: "identity", defaultRule: "optional" },
  { key: "serialNumber", column: "serial_number", label: "Serial number", group: "identity", defaultRule: "optional" },
  { key: "assetTag", column: "asset_tag", label: "Asset tag", group: "identity", defaultRule: "optional" },
  { key: "secondaryAssetTag", column: "secondary_asset_tag", label: "Second asset tag", group: "identity", defaultRule: "hidden" },

  { key: "processor", column: "processor", label: "Processor", group: "specs", defaultRule: "hidden" },
  { key: "storage", column: "storage", label: "Storage", group: "specs", defaultRule: "hidden" },
  { key: "memory", column: "memory", label: "Memory (RAM)", group: "specs", defaultRule: "hidden" },
  { key: "imei", column: "imei", label: "IMEI", group: "specs", defaultRule: "hidden" },
  { key: "ipAddress", column: "ip_address", label: "IP address", group: "specs", defaultRule: "hidden" },
  { key: "simNumber", column: "sim_number", label: "SIM number", group: "specs", defaultRule: "hidden" },

  { key: "ownership", column: "ownership", label: "Owned or leased", group: "purchase", defaultRule: "hidden" },
  { key: "suppliedVia", column: "supplied_via", label: "Supplied via", group: "purchase", defaultRule: "hidden" },
  { key: "assetPrice", column: "asset_price", label: "Price paid", group: "purchase", defaultRule: "optional" },
  { key: "depreciationRate", column: "depreciation_rate", label: "Loses value each year", group: "purchase", defaultRule: "optional" },
  { key: "purchaseDate", column: "purchase_date", label: "Bought on", group: "purchase", defaultRule: "optional" },
  { key: "warrantyExpiry", column: "warranty_expiry", label: "Warranty ends", group: "purchase", defaultRule: "optional" },
  { key: "requisitionNo", column: "requisition_no", label: "Requisition number", group: "purchase", defaultRule: "optional" },
  { key: "lpo", column: "lpo", label: "Purchase order (LPO)", group: "purchase", defaultRule: "optional" },
  { key: "comments", column: "comments", label: "Notes", group: "purchase", defaultRule: "optional" },
];

const BY_KEY = new Map(ASSET_FIELDS.map((f) => [f.key, f]));
const COLUMNS = new Set(ASSET_FIELDS.map((f) => f.column));

/** The rule for a field (by form key) under a type's settings. */
export function ruleFor(rules: FieldRules | null | undefined, key: string): FieldRule {
  const f = BY_KEY.get(key);
  if (!f) return "optional";
  return rules?.[f.column] ?? f.defaultRule;
}

/** Only known columns with known rules, and only where they differ from the default. */
export function cleanRules(input: unknown): FieldRules | null {
  if (!input || typeof input !== "object" || Array.isArray(input)) return null;
  const out: FieldRules = {};
  for (const [column, rule] of Object.entries(input as Record<string, unknown>)) {
    if (!COLUMNS.has(column)) return null;
    if (rule !== "hidden" && rule !== "optional" && rule !== "required") return null;
    const def = ASSET_FIELDS.find((f) => f.column === column)!.defaultRule;
    if (rule !== def) out[column] = rule;
  }
  return out;
}

function isBlank(v: unknown) {
  return v === null || v === undefined || (typeof v === "string" && v.trim() === "") || (typeof v === "number" && Number.isNaN(v));
}

/** Labels of required fields that are empty in a database row. */
export function missingRequired(rules: FieldRules | null | undefined, row: Record<string, unknown>) {
  return ASSET_FIELDS.filter((f) => ruleFor(rules, f.key) === "required" && isBlank(row[f.column])).map((f) => f.label);
}
