import { NextRequest, NextResponse } from "next/server";
import { forbidden, getAuthContext, unauthorized } from "../../libs/authMiddleware";
import { dbError, serverError } from "../../libs/apiErrors";
import { ASSET_TYPE_SELECT, toAssetType } from "../../libs/mappers";

/**
 * Every asset type, hidden ones included, with the fields each one uses.
 * The asset form offers active types; admins manage all of them.
 */
export async function GET() {
  try {
    const auth = await getAuthContext();
    if (!auth) return unauthorized();

    const { data, error } = await auth.supabase
      .from("asset_types")
      .select(ASSET_TYPE_SELECT)
      .order("category")
      .order("sort_order")
      .order("name");
    if (error) return dbError(error, "Error loading asset types");

    return NextResponse.json({ types: (data ?? []).map(toAssetType) }, { status: 200 });
  } catch (error) {
    return serverError(error, "Error loading asset types");
  }
}

/** Admins add a type: { name, category }. It starts with the default fields. */
export async function POST(req: NextRequest) {
  try {
    const auth = await getAuthContext();
    if (!auth) return unauthorized();
    if (auth.user.role !== "admin") return forbidden("Only admins can add asset types");

    const body = await req.json().catch(() => ({}));
    const name = typeof body.name === "string" ? body.name.trim().replace(/\s+/g, " ") : "";
    if (!name) return NextResponse.json({ message: "Enter a name for the type" }, { status: 400 });
    if (!body.category) return NextResponse.json({ message: "Choose a category" }, { status: 400 });

    const { data, error } = await auth.supabase
      .from("asset_types")
      .insert({ name, category: body.category })
      .select(ASSET_TYPE_SELECT)
      .single();
    if (error) {
      if (error.code === "23505") {
        return NextResponse.json({ message: `There is already a type called “${name}”` }, { status: 400 });
      }
      return dbError(error, "Error adding the asset type");
    }

    return NextResponse.json({ type: toAssetType(data) }, { status: 201 });
  } catch (error) {
    return serverError(error, "Error adding the asset type");
  }
}
