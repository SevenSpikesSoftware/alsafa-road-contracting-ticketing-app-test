import { NextRequest, NextResponse } from "next/server";
import { getAuthContext, unauthorized } from "../../libs/authMiddleware";
import { TICKET_SELECT, ticketInput, toTicket } from "../../libs/mappers";
import { dbError, serverError } from "../../libs/apiErrors";

// Row-level security decides which tickets come back:
// admins and engineers see all, users see their own.
export async function GET() {
  try {
    const auth = await getAuthContext();
    if (!auth) return unauthorized();

    const { data, error } = await auth.supabase
      .from("tickets")
      .select(TICKET_SELECT)
      .eq("active", true)
      .order("created_at", { ascending: false });

    if (error) return dbError(error, "Error fetching tickets");

    return NextResponse.json(
      { message: "Tickets fetched successfully", tickets: data.map(toTicket) },
      { status: 200 }
    );
  } catch (error) {
    return serverError(error, "Error fetching tickets");
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await getAuthContext();
    if (!auth) return unauthorized();

    const { formData } = await req.json();

    const { data, error } = await auth.supabase
      .from("tickets")
      .insert({ ...ticketInput(formData ?? {}), created_by: auth.user._id })
      .select(TICKET_SELECT)
      .single();

    if (error) return dbError(error, "Error creating ticket");

    return NextResponse.json(
      { message: "Ticket Created", ticket: toTicket(data) },
      { status: 201 }
    );
  } catch (error) {
    return serverError(error, "Error creating ticket");
  }
}
