import { NextResponse } from "next/server";
import { forbidden, getAuthContext, isStaff, unauthorized } from "../../../libs/authMiddleware";
import { EMPLOYEE_SELECT, toEmployee } from "../../../libs/mappers";
import { dbError, serverError } from "../../../libs/apiErrors";

/**
 * Pairs of directory rows that may be one person (the employee_review view):
 * the same employee code, or look-alike names. Each pair comes with both
 * full records so the page can show what each one holds.
 */
export async function GET() {
  try {
    const auth = await getAuthContext();
    if (!auth) return unauthorized();
    if (!isStaff(auth.user)) return forbidden("Only admins and engineers can review the directory");

    const { data: pairs, error } = await auth.supabase
      .from("employee_review")
      .select("reason, employee_id, other_employee_id, name_similarity")
      .order("name_similarity", { ascending: false })
      .limit(200);
    if (error) return dbError(error, "Error fetching possible duplicates");

    const ids = [...new Set(pairs.flatMap((p) => [p.employee_id, p.other_employee_id]))];
    const { data: people, error: peopleError } = ids.length
      ? await auth.supabase.from("employee_directory").select(EMPLOYEE_SELECT).in("id", ids)
      : { data: [], error: null };
    if (peopleError) return dbError(peopleError, "Error fetching possible duplicates");

    const byId = new Map(people!.map((p) => [p.id, toEmployee(p)]));

    return NextResponse.json(
      {
        pairs: pairs
          .filter((p) => byId.has(p.employee_id) && byId.has(p.other_employee_id))
          .map((p) => ({
            reason: p.reason,
            similarity: Number(p.name_similarity),
            a: byId.get(p.employee_id),
            b: byId.get(p.other_employee_id),
          })),
      },
      { status: 200 }
    );
  } catch (error) {
    return serverError(error, "Error fetching possible duplicates");
  }
}
