import { NextRequest, NextResponse } from "next/server";
import Ticket from "../../(models)/Ticket";
import connectMongoDB from "../../libs/mongodb";
import { requireAuth, authMiddleware } from "../../libs/authMiddleware";
import { TicketResponse, TicketFormData } from "../../types";

export const POST = requireAuth(
  async (req: NextRequest): Promise<NextResponse<TicketResponse>> => {
    try {
      await connectMongoDB();

      const body = await req.json();
      const { formData }: { formData: TicketFormData } = body;

      // Add user to the ticket data
      const ticketData = {
        ...formData,
        createdBy: (req as any).user._id,
      };

      const ticket = await Ticket.create(ticketData);

      return NextResponse.json(
        { message: "Ticket Created", ticket: ticket as any },
        { status: 201 }
      );
    } catch (error: any) {
      console.error("Database connection error:", error);
      return NextResponse.json(
        { message: "Error", error: error.message },
        { status: 500 }
      );
    }
  }
);

export async function GET(
  req: NextRequest
): Promise<NextResponse<TicketResponse>> {
  try {
    await connectMongoDB();
    const user = await authMiddleware(req);

    if (!user) {
      return NextResponse.json(
        { message: "Authentication required" },
        { status: 401 }
      );
    }

    let tickets;

    if (user.role === "admin") {
      tickets = await Ticket.find({ active: true })
        .populate("createdBy assignedTo", "name email")
        .sort({ createdAt: -1 });
    } else if (user.role === "engineer") {
      tickets = await Ticket.find({ active: true })
        .populate("createdBy", "name")
        .sort({ createdAt: -1 });
    } else {
      tickets = await Ticket.find({
        createdBy: user._id,
        active: true,
      })
        .populate("createdBy assignedTo", "name email")
        .sort({ createdAt: -1 });
    }

    return NextResponse.json(
      { message: "Tickets fetched successfully", tickets: tickets as any },
      { status: 200 }
    );
  } catch (error: any) {
    console.error("Database connection error:", error);
    return NextResponse.json(
      { message: "Error", error: error.message },
      { status: 500 }
    );
  }
}
