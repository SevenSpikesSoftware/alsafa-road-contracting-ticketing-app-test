import { NextRequest, NextResponse } from "next/server";
import { forbidden, getAuthContext, unauthorized } from "../../../libs/authMiddleware";
import { dbError, serverError } from "../../../libs/apiErrors";

/**
 * Combines two directory rows that are one person (admins only).
 * Body: { keepId, removeId }. Devices, history and licences move to keepId;
 * the other spelling is kept; removeId is deleted.
 */
export async function POST(req: NextRequest) {
  try {
    const auth = await getAuthContext();
    if (!auth) return unauthorized();
    if (auth.user.role !== "admin") return forbidden("Only admins can merge people");

    const { keepId, removeId } = await req.json().catch(() => ({}));
    if (!keepId || !removeId || keepId === removeId) {
      return NextResponse.json({ message: "Choose two different people" }, { status: 400 });
    }

    const { error } = await auth.supabase.rpc("merge_employees", { p_keep: keepId, p_remove: removeId });
    if (error) return dbError(error, "Error merging the two records");

    return NextResponse.json({ message: "Merged", keepId }, { status: 200 });
  } catch (error) {
    return serverError(error, "Error merging the two records");
  }
}
