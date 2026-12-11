import { NextResponse } from "next/server";
import { getAuthContext, unauthorized } from "../../libs/authMiddleware";
import { dbError, serverError } from "../../libs/apiErrors";

// Active users, for pickers such as the asset "Assigned To" dropdown.
export async function GET() {
  try {
    const auth = await getAuthContext();
    if (!auth) return unauthorized();

    const { data, error } = await auth.supabase
      .from("profiles")
      .select("id, name, email, role, department")
      .eq("active", true)
      .order("name");

    if (error) return dbError(error, "Error fetching users");

    return NextResponse.json(
      {
        users: data.map((p) => ({
          _id: p.id,
          name: p.name,
          email: p.email,
          role: p.role,
          department: p.department,
        })),
      },
      { status: 200 }
    );
  } catch (error) {
    return serverError(error, "Error fetching users");
  }
}
