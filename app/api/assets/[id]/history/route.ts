import { NextRequest, NextResponse } from "next/server";
import { getAuthContext, unauthorized } from "../../../../libs/authMiddleware";
import { ASSET_MOVE_SELECT, toAssetMove } from "../../../../libs/mappers";
import { dbError, serverError } from "../../../../libs/apiErrors";

type Params = { params: Promise<{ id: string }> };

// Who has held the asset, newest first. Visible to whoever can see the asset.
export async function GET(_req: NextRequest, { params }: Params) {
  try {
    const auth = await getAuthContext();
    if (!auth) return unauthorized();

    const { id } = await params;

    const { data, error } = await auth.supabase
      .from("asset_assignments")
      .select(ASSET_MOVE_SELECT)
      .eq("asset_id", id)
      // The current stretch first, then by when it was recorded; imported
      // rows have no dates, so created_at keeps the register's order.
      .order("is_current", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(200);

    if (error) return dbError(error, "Error fetching asset history");

    return NextResponse.json({ history: data.map(toAssetMove) }, { status: 200 });
  } catch (error) {
    return serverError(error, "Error fetching asset history");
  }
}
