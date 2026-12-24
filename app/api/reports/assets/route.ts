import { NextResponse } from "next/server";
import { forbidden, getAuthContext, isStaff, unauthorized } from "../../../libs/authMiddleware";
import { dbError, serverError } from "../../../libs/apiErrors";

/**
 * The asset dashboard's numbers, worked out by asset_overview() in the
 * database. Row-level security applies: engineers get their department's.
 */
export async function GET() {
  try {
    const auth = await getAuthContext();
    if (!auth) return unauthorized();
    if (!isStaff(auth.user)) return forbidden("Only admins and engineers can see asset reports");

    const { data, error } = await auth.supabase.rpc("asset_overview");
    if (error) return dbError(error, "Error building the asset overview");

    return NextResponse.json({ overview: data }, { status: 200 });
  } catch (error) {
    return serverError(error, "Error building the asset overview");
  }
}
