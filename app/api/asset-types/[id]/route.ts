import { NextRequest, NextResponse } from "next/server";
import { forbidden, getAuthContext, unauthorized } from "../../../libs/authMiddleware";
import { dbError, serverError } from "../../../libs/apiErrors";
import { ASSET_TYPE_SELECT, toAssetType } from "../../../libs/mappers";
import { cleanRules } from "../../../libs/assetFields";

type Params = { params: Promise<{ id: string }> };

/**
 * Admins change a type: any of { name, category, active, fieldRules }.
 * fieldRules maps database columns to "hidden" | "optional" | "required";
 * a rename or new category is copied to the type's assets by the database.
 */
export async function PUT(req: NextRequest, { params }: Params) {
  try {
    const auth = await getAuthContext();
    if (!auth) return unauthorized();
    if (auth.user.role !== "admin") return forbidden("Only admins can change asset types");

    const { id } = await params;
    const body = await req.json().catch(() => ({}));
    const changes: Record<string, unknown> = {};

    if ("name" in body) {
      const name = typeof body.name === "string" ? body.name.trim().replace(/\s+/g, " ") : "";
      if (!name) return NextResponse.json({ message: "Enter a name for the type" }, { status: 400 });
      changes.name = name;
    }
    if ("category" in body) changes.category = body.category;
    if ("active" in body) changes.active = !!body.active;
    if ("fieldRules" in body) {
      const rules = cleanRules(body.fieldRules);
      if (!rules) return NextResponse.json({ message: "Those field settings are not valid" }, { status: 400 });
      changes.field_rules = rules;
    }
    if (!Object.keys(changes).length) {
      return NextResponse.json({ message: "Nothing to update" }, { status: 400 });
    }

    const { data, error } = await auth.supabase
      .from("asset_types")
      .update(changes)
      .eq("id", id)
      .select(ASSET_TYPE_SELECT)
      .single();
    if (error) {
      if (error.code === "23505") {
        return NextResponse.json({ message: `There is already a type called “${changes.name}”` }, { status: 400 });
      }
      return dbError(error, "Error saving the asset type");
    }

    return NextResponse.json({ type: toAssetType(data) }, { status: 200 });
  } catch (error) {
    return serverError(error, "Error saving the asset type");
  }
}
