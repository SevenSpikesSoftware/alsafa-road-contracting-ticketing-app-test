import type { SupabaseClient } from "@supabase/supabase-js";
import { FieldRules, missingRequired } from "./assetFields";

const IPV4 = /^(25[0-5]|2[0-4]\d|1?\d?\d)(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3}$/;

/**
 * Checks an asset about to be saved against its type's settings: the type
 * exists, every required field is filled in, and IMEI / IP address look
 * right. `row` is the database row being written; `existing` is the stored
 * asset when updating, so fields the form did not send still count.
 * Returns a message for the person, or null when the asset can be saved.
 */
export async function checkAsset(
  supabase: SupabaseClient,
  row: Record<string, any>,
  existing?: Record<string, any> | null
): Promise<string | null> {
  const merged = { ...(existing ?? {}), ...row };

  if (!merged.asset_type_id) return "Choose the type of asset.";

  const { data: type, error } = await supabase
    .from("asset_types")
    .select("name, field_rules")
    .eq("id", merged.asset_type_id)
    .maybeSingle();
  if (error || !type) return "That type of asset no longer exists. Choose another.";

  const missing = missingRequired(type.field_rules as FieldRules, merged);
  if (missing.length) {
    return `A ${type.name} needs ${missing.length === 1 ? "this" : "these"} filled in: ${missing.join(", ")}.`;
  }

  if (row.imei && !/^\d{14,16}$/.test(row.imei)) return "The IMEI should be 14 to 16 digits.";
  if (row.ip_address && !IPV4.test(row.ip_address) && !row.ip_address.includes(":")) {
    return "The IP address is not valid, e.g. 192.168.1.20.";
  }
  return null;
}
