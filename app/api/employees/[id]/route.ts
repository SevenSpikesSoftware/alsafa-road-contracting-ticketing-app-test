import { NextRequest, NextResponse } from "next/server";
import { forbidden, getAuthContext, isStaff, unauthorized } from "../../../libs/authMiddleware";
import {
  ASSET_MOVE_SELECT,
  ASSET_SELECT,
  EMPLOYEE_SELECT,
  employeeInput,
  toAsset,
  toAssetMove,
  toEmployee,
  toLicence,
} from "../../../libs/mappers";
import { dbError, serverError } from "../../../libs/apiErrors";

type Params = { params: Promise<{ id: string }> };

/**
 * One person: their record, what they hold now, what they held before and
 * their software licences. Staff see anyone; a user sees their own record.
 */
export async function GET(_req: NextRequest, { params }: Params) {
  try {
    const auth = await getAuthContext();
    if (!auth) return unauthorized();

    const { id } = await params;

    const { data: employee, error } = await auth.supabase
      .from("employee_directory")
      .select(EMPLOYEE_SELECT)
      .eq("id", id)
      .single();
    if (error) return dbError(error, "Error fetching the person");

    const [assets, past, licences] = await Promise.all([
      auth.supabase
        .from("assets")
        .select(ASSET_SELECT)
        .eq("employee_id", id)
        .eq("active", true)
        .order("assigned_date", { ascending: false, nullsFirst: false }),
      auth.supabase
        .from("asset_assignments")
        .select(
          `${ASSET_MOVE_SELECT}, asset:assets!asset_assignments_asset_id_fkey(id, asset_number, asset_tag, brand, asset_model, sub_category, category, active)`
        )
        .eq("employee_id", id)
        .eq("is_current", false)
        .order("created_at", { ascending: false })
        .limit(100),
      // Licences are visible to admins and IT engineers only; product keys
      // are never sent.
      auth.supabase
        .from("software_licenses")
        .select("id, software_name, vendor, issued_on, asset_tag, asset_id")
        .eq("employee_id", id)
        .eq("active", true)
        .order("issued_on", { ascending: false, nullsFirst: false }),
    ]);

    if (assets.error) return dbError(assets.error, "Error fetching the person's assets");
    if (past.error) return dbError(past.error, "Error fetching the person's history");

    return NextResponse.json(
      {
        employee: toEmployee(employee),
        assets: assets.data.map(toAsset),
        history: past.data.filter((r: any) => r.asset?.active !== false).map(toAssetMove),
        licences: licences.error ? [] : licences.data.map(toLicence),
        canSeeLicences: !licences.error,
      },
      { status: 200 }
    );
  } catch (error) {
    return serverError(error, "Error fetching the person");
  }
}

// Staff edit a person's details; only admins link or unlink an app login.
export async function PUT(req: NextRequest, { params }: Params) {
  try {
    const auth = await getAuthContext();
    if (!auth) return unauthorized();
    if (!isStaff(auth.user)) return forbidden("Only admins and engineers can change the directory");

    const { id } = await params;
    const { formData } = await req.json().catch(() => ({}));
    const changes = employeeInput(formData ?? {});

    if ("profile_id" in changes && auth.user.role !== "admin") {
      return forbidden("Only admins can link a person to an app login");
    }
    if ("full_name" in changes && !String(changes.full_name ?? "").trim()) {
      return NextResponse.json({ message: "Enter the person's name" }, { status: 400 });
    }
    if (Object.keys(changes).length === 0) {
      return NextResponse.json({ message: "Nothing to update" }, { status: 400 });
    }

    const { error } = await auth.supabase.from("employees").update(changes).eq("id", id).select("id").single();
    if (error) {
      if (error.code === "23505") {
        return NextResponse.json({ message: "That login is already linked to someone else" }, { status: 400 });
      }
      return dbError(error, "Error updating the person");
    }

    const { data, error: readError } = await auth.supabase
      .from("employee_directory")
      .select(EMPLOYEE_SELECT)
      .eq("id", id)
      .single();
    if (readError) return dbError(readError, "Error reading the person");

    return NextResponse.json({ message: "Saved", employee: toEmployee(data) }, { status: 200 });
  } catch (error) {
    return serverError(error, "Error updating the person");
  }
}
