import { NextRequest, NextResponse } from "next/server";
import { forbidden, getAuthContext, isStaff, unauthorized } from "../../libs/authMiddleware";
import { EMPLOYEE_SELECT, employeeInput, toEmployee } from "../../libs/mappers";
import { dbError, serverError } from "../../libs/apiErrors";

const SHOW = ["people", "shared", "active", "left", "all"] as const;

/**
 * The staff directory, searched and paged in the database.
 *   ?q=      name, other spelling, code, site or job title
 *   ?show=   people (default) | shared (teams, consultants, stores) |
 *            active (people and shared) | left | all
 *   ?sort=   name (default) | assets
 *   ?page=, ?limit= (max 100)
 */
export async function GET(req: NextRequest) {
  try {
    const auth = await getAuthContext();
    if (!auth) return unauthorized();
    if (!isStaff(auth.user)) return forbidden("Only admins and engineers can browse the staff directory");

    const sp = req.nextUrl.searchParams;
    const q = (sp.get("q") ?? "").trim().toLowerCase();
    const show = (SHOW as readonly string[]).includes(sp.get("show") ?? "") ? sp.get("show")! : "people";
    const sort = sp.get("sort") === "assets" ? "assets" : "name";
    const limit = Math.min(100, Math.max(1, Number(sp.get("limit")) || 25));
    const page = Math.max(1, Number(sp.get("page")) || 1);
    const from = (page - 1) * limit;

    let query = auth.supabase.from("employee_directory").select(EMPLOYEE_SELECT, { count: "exact" });

    if (show === "people") query = query.eq("active", true).eq("is_shared", false);
    if (show === "shared") query = query.eq("active", true).eq("is_shared", true);
    if (show === "active") query = query.eq("active", true);
    if (show === "left") query = query.eq("active", false);

    // Each word must appear somewhere, so "sam site" finds Sam at Site A.
    for (const word of q.split(/\s+/).filter(Boolean).slice(0, 5)) {
      const escaped = word.replace(/[\\%_]/g, (c) => `\\${c}`);
      query = query.ilike("search_text", `%${escaped}%`);
    }

    if (sort === "assets") query = query.order("asset_count", { ascending: false });
    query = query.order("full_name").order("id").range(from, from + limit - 1);

    const { data, error, count } = await query;
    if (error) return dbError(error, "Error fetching employees");

    return NextResponse.json(
      { employees: data.map(toEmployee), total: count ?? data.length, page, pageSize: limit },
      { status: 200 }
    );
  } catch (error) {
    return serverError(error, "Error fetching employees");
  }
}

// Adds someone to the directory (staff). Linking a login is admin-only.
export async function POST(req: NextRequest) {
  try {
    const auth = await getAuthContext();
    if (!auth) return unauthorized();
    if (!isStaff(auth.user)) return forbidden("Only admins and engineers can add people");

    const { formData } = await req.json().catch(() => ({}));
    const row = employeeInput(formData ?? {});

    if (!row.full_name || !String(row.full_name).trim()) {
      return NextResponse.json({ message: "Enter the person's name" }, { status: 400 });
    }
    if ("profile_id" in row && auth.user.role !== "admin") delete row.profile_id;

    const { data, error } = await auth.supabase.from("employees").insert(row).select("id").single();
    if (error) return dbError(error, "Error adding the person");

    const { data: created, error: readError } = await auth.supabase
      .from("employee_directory")
      .select(EMPLOYEE_SELECT)
      .eq("id", data.id)
      .single();
    if (readError) return dbError(readError, "Error reading the person");

    return NextResponse.json({ message: "Person added", employee: toEmployee(created) }, { status: 201 });
  } catch (error) {
    return serverError(error, "Error adding the person");
  }
}
