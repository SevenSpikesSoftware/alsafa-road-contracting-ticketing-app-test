import { NextRequest, NextResponse } from "next/server";
import { getAuthContext, unauthorized } from "../../libs/authMiddleware";
import {
  REQUISITION_SELECT,
  requisitionInput,
  requisitionItemsInput,
  toRequisition,
} from "../../libs/mappers";
import { dbError, serverError } from "../../libs/apiErrors";

// Row-level security: admins see all, engineers their department's,
// users their own.
export async function GET() {
  try {
    const auth = await getAuthContext();
    if (!auth) return unauthorized();

    const { data, error } = await auth.supabase
      .from("requisitions")
      .select(REQUISITION_SELECT)
      .eq("active", true)
      .order("created_at", { ascending: false });

    if (error) return dbError(error, "Error fetching requisitions");

    return NextResponse.json(
      { requisitions: data.map(toRequisition) },
      { status: 200 }
    );
  } catch (error) {
    return serverError(error, "Error fetching requisitions");
  }
}

/**
 * Creates the requisition and its items in one transaction (see the
 * create_requisition database function). The requester, staff name, email
 * and department come from the signed-in user's profile, and the
 * requisition number and total are worked out by the database.
 */
export async function POST(req: NextRequest) {
  try {
    const auth = await getAuthContext();
    if (!auth) return unauthorized();

    const body = await req.json();

    const { data: id, error } = await auth.supabase.rpc("create_requisition", {
      p_requisition: requisitionInput(body ?? {}),
      p_items: requisitionItemsInput(body?.items),
    });

    if (error) return dbError(error, "Error creating requisition");

    const { data, error: fetchError } = await auth.supabase
      .from("requisitions")
      .select(REQUISITION_SELECT)
      .eq("id", id)
      .single();

    if (fetchError) return dbError(fetchError, "Error creating requisition");

    return NextResponse.json(
      {
        message: "Requisition Created Successfully",
        requisition: toRequisition(data),
      },
      { status: 201 }
    );
  } catch (error) {
    return serverError(error, "Error creating requisition");
  }
}
