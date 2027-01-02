import { NextRequest, NextResponse } from "next/server";
import { forbidden, getAuthContext, isStaff, unauthorized } from "../../../../libs/authMiddleware";
import { ASSET_SELECT, toAsset } from "../../../../libs/mappers";
import { dbError, serverError } from "../../../../libs/apiErrors";

type Params = { params: Promise<{ id: string }> };

const DATE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Hands the asset to someone, or from one person to another.
 * Body: { employeeId } for someone in the directory, or { holderName,
 * employeeCode } for someone new; plus optional { locationId, date, notes }.
 * checkout_asset() records the hand-over in the asset's history.
 */
export async function POST(req: NextRequest, { params }: Params) {
  try {
    const auth = await getAuthContext();
    if (!auth) return unauthorized();
    if (!isStaff(auth.user)) return forbidden("Only admins and engineers can hand out assets");

    const { id } = await params;
    const body = await req.json().catch(() => ({}));
    const employeeId = typeof body.employeeId === "string" && body.employeeId ? body.employeeId : null;
    const holderName = typeof body.holderName === "string" ? body.holderName.trim() : "";

    if (!employeeId && !holderName) {
      return NextResponse.json({ message: "Choose who the asset is going to" }, { status: 400 });
    }
    if (body.date && !DATE.test(body.date)) {
      return NextResponse.json({ message: "The date is not valid" }, { status: 400 });
    }

    const { error } = await auth.supabase.rpc("checkout_asset", {
      p_asset_id: id,
      p_employee_id: employeeId,
      p_holder_name: employeeId ? null : holderName,
      p_employee_code: employeeId ? null : body.employeeCode || null,
      p_location_id: body.locationId || null,
      p_on: body.date || null,
      p_notes: body.notes || null,
    });
    if (error) return dbError(error, "Error handing out the asset");

    const { data, error: readError } = await auth.supabase
      .from("assets")
      .select(ASSET_SELECT)
      .eq("id", id)
      .single();
    if (readError) return dbError(readError, "Error reading the asset");

    return NextResponse.json({ message: "Asset handed over", asset: toAsset(data) }, { status: 200 });
  } catch (error) {
    return serverError(error, "Error handing out the asset");
  }
}
