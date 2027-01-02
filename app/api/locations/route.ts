import { NextResponse } from "next/server";
import { getAuthContext, unauthorized } from "../../libs/authMiddleware";
import { dbError, serverError } from "../../libs/apiErrors";

/**
 * Every site, hidden ones included (active = false), so a record whose site
 * was hidden still shows it. The dropdowns only offer active sites.
 */
export async function GET() {
  try {
    const auth = await getAuthContext();
    if (!auth) return unauthorized();

    const { data, error } = await auth.supabase
      .from("locations")
      .select("id, name, country, active")
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true });
    if (error) return dbError(error, "Error loading sites");

    const locations = (data ?? []).map((l) => ({ _id: l.id, name: l.name, country: l.country, active: l.active }));
    return NextResponse.json({ locations }, { status: 200 });
  } catch (error) {
    return serverError(error, "Error loading sites");
  }
}
