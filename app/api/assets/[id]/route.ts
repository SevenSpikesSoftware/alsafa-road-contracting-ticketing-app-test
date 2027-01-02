import { NextRequest, NextResponse } from "next/server";
import { getAuthContext, unauthorized } from "../../../libs/authMiddleware";
import { ASSET_SELECT, assetInput, toAsset } from "../../../libs/mappers";
import { dbError, serverError } from "../../../libs/apiErrors";
import { checkAsset } from "../../../libs/assetChecks";

type Params = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: Params) {
  try {
    const auth = await getAuthContext();
    if (!auth) return unauthorized();

    const { id } = await params;

    const { data, error } = await auth.supabase
      .from("assets")
      .select(ASSET_SELECT)
      .eq("id", id)
      .single();

    if (error) return dbError(error, "Error fetching asset");

    return NextResponse.json({ asset: toAsset(data) }, { status: 200 });
  } catch (error) {
    return serverError(error, "Error fetching asset");
  }
}

// Admins update any asset; engineers update their department's (RLS).
export async function PUT(req: NextRequest, { params }: Params) {
  try {
    const auth = await getAuthContext();
    if (!auth) return unauthorized();

    const { id } = await params;
    const { formData } = await req.json();
    const changes = assetInput(formData ?? {});

    if (Object.keys(changes).length === 0) {
      return NextResponse.json({ message: "Nothing to update" }, { status: 400 });
    }

    // The type's required fields, counting what is already stored.
    const { data: existing, error: readError } = await auth.supabase.from("assets").select("*").eq("id", id).single();
    if (readError) return dbError(readError, "Error fetching asset");
    const problem = await checkAsset(auth.supabase, changes, existing);
    if (problem) return NextResponse.json({ message: problem }, { status: 400 });

    const { data, error } = await auth.supabase
      .from("assets")
      .update(changes)
      .eq("id", id)
      .select(ASSET_SELECT)
      .single();

    if (error) return dbError(error, "Error updating asset");

    return NextResponse.json(
      { message: "Asset Updated Successfully", asset: toAsset(data) },
      { status: 200 }
    );
  } catch (error) {
    return serverError(error, "Error updating asset");
  }
}

// Soft delete (active = false), admins only.
export async function DELETE(_req: NextRequest, { params }: Params) {
  try {
    const auth = await getAuthContext();
    if (!auth) return unauthorized();

    if (auth.user.role !== "admin") {
      return NextResponse.json(
        { message: "Unauthorized. Only admins can delete assets." },
        { status: 403 }
      );
    }

    const { id } = await params;

    const { error } = await auth.supabase
      .from("assets")
      .update({ active: false })
      .eq("id", id)
      .select("id")
      .single();

    if (error) return dbError(error, "Error deleting asset");

    return NextResponse.json(
      { message: "Asset Deleted Successfully" },
      { status: 200 }
    );
  } catch (error) {
    return serverError(error, "Error deleting asset");
  }
}
