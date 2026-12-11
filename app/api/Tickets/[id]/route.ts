import { NextRequest, NextResponse } from "next/server";
import { getAuthContext, unauthorized } from "../../../libs/authMiddleware";
import { TICKET_SELECT, ticketInput, toTicket } from "../../../libs/mappers";
import { dbError, serverError } from "../../../libs/apiErrors";

type Params = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: Params) {
  try {
    const auth = await getAuthContext();
    if (!auth) return unauthorized();

    const { id } = await params;

    const { data, error } = await auth.supabase
      .from("tickets")
      .select(TICKET_SELECT)
      .eq("id", id)
      .single();

    if (error) return dbError(error, "Error fetching ticket");

    return NextResponse.json({ foundTicket: toTicket(data) }, { status: 200 });
  } catch (error) {
    return serverError(error, "Error fetching ticket");
  }
}

/**
 * Field rules are enforced by the database trigger enforce_ticket_update_rules:
 *   admin    -> any field
 *   engineer -> status, progress, assignment
 *   user     -> title, description, category, country, location (own tickets)
 * Sending unchanged values for other fields is fine; only real changes count.
 */
export async function PUT(req: NextRequest, { params }: Params) {
  try {
    const auth = await getAuthContext();
    if (!auth) return unauthorized();

    const { id } = await params;
    const { formData } = await req.json();
    const changes = ticketInput(formData ?? {});

    if (Object.keys(changes).length === 0) {
      return NextResponse.json({ message: "Nothing to update" }, { status: 400 });
    }

    const { data, error } = await auth.supabase
      .from("tickets")
      .update(changes)
      .eq("id", id)
      .select(TICKET_SELECT)
      .single();

    if (error) return dbError(error, "Error updating ticket");

    return NextResponse.json(
      { message: "Ticket Updated", ticket: toTicket(data) },
      { status: 200 }
    );
  } catch (error) {
    return serverError(error, "Error updating ticket");
  }
}

// Admins can delete any ticket; users can delete their own (enforced by RLS).
export async function DELETE(_req: NextRequest, { params }: Params) {
  try {
    const auth = await getAuthContext();
    if (!auth) return unauthorized();

    const { id } = await params;

    const { data, error } = await auth.supabase
      .from("tickets")
      .delete()
      .eq("id", id)
      .select("id");

    if (error) return dbError(error, "Error deleting ticket");

    if (!data?.length) {
      return NextResponse.json(
        { message: "Ticket not found or you can only delete your own tickets" },
        { status: 404 }
      );
    }

    return NextResponse.json({ message: "Ticket Deleted" }, { status: 200 });
  } catch (error) {
    return serverError(error, "Error deleting ticket");
  }
}
