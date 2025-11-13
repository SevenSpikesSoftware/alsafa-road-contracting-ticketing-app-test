import Ticket from "../../(models)/Ticket";
import { NextResponse } from "next/server";
import connectMongoDB from "../../libs/mongodb";
import { requireAuth, authMiddleware } from "../../libs/authMiddleware";

export const POST = requireAuth(async (req) => {
  try {
    await connectMongoDB();
    const body = await req.json();
    const ticketData = body.formData;

    ticketData.createdBy = req.user._id;

    await Ticket.create(ticketData);

    return NextResponse.json({ message: "Ticket Created" }, { status: 201 });
  } catch (error) {
    console.error("Database connection error:", error);
    return NextResponse.json(
      { message: "Error", error: error.message },
      { status: 500 }
    );
  }
});

export async function GET(req) {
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
      tickets = await Ticket.find().populate(
        "createdBy assignedTo",
        "name email"
      );
    } else if (user.role === "engineer") {
      tickets = await Ticket.find().populate("createdBy", "name");
    } else {
      tickets = await Ticket.find({ createdBy: user._id }).populate(
        "createdBy assignedTo",
        "name email"
      );
    }

    return NextResponse.json({ tickets }, { status: 200 });
  } catch (error) {
    console.error("Database connection error:", error);
    return NextResponse.json(
      { message: "Error", error: error.message },
      { status: 500 }
    );
  }
}
