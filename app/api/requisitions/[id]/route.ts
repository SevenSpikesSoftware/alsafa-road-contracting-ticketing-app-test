import { NextRequest, NextResponse } from "next/server";
import { getAuthContext, unauthorized } from "../../../libs/authMiddleware";
import {
  REQUISITION_DETAIL_SELECT,
  requisitionInput,
  requisitionItemsInput,
  toRequisition,
} from "../../../libs/mappers";
import { dbError, serverError } from "../../../libs/apiErrors";

type Params = { params: Promise<{ id: string }> };

async function fetchRequisition(supabase: any, id: string) {
  return supabase
    .from("requisitions")
    .select(REQUISITION_DETAIL_SELECT)
    .eq("id", id)
    .single();
}

// Includes items, approvals, history and attachments.
export async function GET(_req: NextRequest, { params }: Params) {
  try {
    const auth = await getAuthContext();
    if (!auth) return unauthorized();

    const { id } = await params;
    const { data, error } = await fetchRequisition(auth.supabase, id);

    if (error) return dbError(error, "Error fetching requisition");

    return NextResponse.json({ requisition: toRequisition(data) }, { status: 200 });
  } catch (error) {
    return serverError(error, "Error fetching requisition");
  }
}

/**
 * Edit rules are enforced by RLS and the enforce_requisition_update_rules
 * trigger: admins edit anything, engineers edit their department's,
 * requesters edit only DRAFTs (and may submit or cancel them).
 * Sending `items` replaces all line items.
 */
export async function PUT(req: NextRequest, { params }: Params) {
  try {
    const auth = await getAuthContext();
    if (!auth) return unauthorized();

    const { id } = await params;
    const body = await req.json();
    const changes = requisitionInput(body ?? {});

    if (Array.isArray(body?.items)) {
      const { error } = await auth.supabase.rpc("replace_requisition_items", {
        p_requisition_id: id,
        p_items: requisitionItemsInput(body.items),
      });
      if (error) return dbError(error, "Error updating requisition items");
    }

    if (Object.keys(changes).length > 0) {
      const { error } = await auth.supabase
        .from("requisitions")
        .update(changes)
        .eq("id", id)
        .select("id")
        .single();
      if (error) return dbError(error, "Error updating requisition");
    }

    const { data, error } = await fetchRequisition(auth.supabase, id);
    if (error) return dbError(error, "Error updating requisition");

    return NextResponse.json(
      {
        message: "Requisition updated successfully",
        requisition: toRequisition(data),
      },
      { status: 200 }
    );
  } catch (error) {
    return serverError(error, "Error updating requisition");
  }
}

// Soft delete (active = false): admins, or the requester for their own.
export async function DELETE(_req: NextRequest, { params }: Params) {
  try {
    const auth = await getAuthContext();
    if (!auth) return unauthorized();

    const { id } = await params;

    const { data: existing, error: findError } = await auth.supabase
      .from("requisitions")
      .select("id, requested_by")
      .eq("id", id)
      .single();

    if (findError) return dbError(findError, "Error deleting requisition");

    if (auth.user.role !== "admin" && existing.requested_by !== auth.user._id) {
      return NextResponse.json(
        { message: "You can only delete your own requisitions" },
        { status: 403 }
      );
    }

    const { error } = await auth.supabase
      .from("requisitions")
      .update({ active: false })
      .eq("id", id);

    if (error) return dbError(error, "Error deleting requisition");

    return NextResponse.json(
      { message: "Requisition deleted successfully" },
      { status: 200 }
    );
  } catch (error) {
    return serverError(error, "Error deleting requisition");
  }
}
