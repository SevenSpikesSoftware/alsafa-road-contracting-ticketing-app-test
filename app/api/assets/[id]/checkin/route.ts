import { NextRequest, NextResponse } from "next/server";
import { forbidden, getAuthContext, isStaff, unauthorized } from "../../../../libs/authMiddleware";
import { ASSET_SELECT, toAsset } from "../../../../libs/mappers";
import { dbError, serverError } from "../../../../libs/apiErrors";

type Params = { params: Promise<{ id: string }> };

const DATE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Takes the asset back into the store.
 * Body (all optional): { locationId, status, date, notes }. status records the
 * condition it came back in, e.g. DAMAGED.
 */
export async function POST(req: NextRequest, { params }: Params) {
  try {
    const auth = await getAuthContext();
    if (!auth) return unauthorized();
    if (!isStaff(auth.user)) return forbidden("Only admins and engineers can take assets back");

    const { id } = await params;
    const body = await req.json().catch(() => ({}));

    if (body.date && !DATE.test(body.date)) {
      return NextResponse.json({ message: "The date is not valid" }, { status: 400 });
    }

    const { error } = await auth.supabase.rpc("checkin_asset", {
      p_asset_id: id,
      p_location_id: body.locationId || null,
      p_status: body.status || null,
      p_on: body.date || null,
      p_notes: body.notes || null,
    });
    if (error) return dbError(error, "Error taking the asset back");

    const { data, error: readError } = await auth.supabase
      .from("assets")
      .select(ASSET_SELECT)
      .eq("id", id)
      .single();
    if (readError) return dbError(readError, "Error reading the asset");

    return NextResponse.json({ message: "Asset returned", asset: toAsset(data) }, { status: 200 });
  } catch (error) {
    return serverError(error, "Error taking the asset back");
  }
}
