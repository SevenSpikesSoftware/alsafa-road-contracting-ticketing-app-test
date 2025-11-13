import Ticket from "../../../(models)/Ticket";
import { NextResponse } from "next/server";
import connectMongoDB from "../../../libs/mongodb";

export async function DELETE(req, { params }) {
  try {
    await connectMongoDB();

    const { id } = await params;

    // Check if id is provided and valid
    if (!id) {
      return NextResponse.json(
        { message: "Ticket ID is required" },
        { status: 400 }
      );
    }

    console.log("Attempting to delete ticket with ID:", id);

    const deletedTicket = await Ticket.findByIdAndDelete(id);

    if (!deletedTicket) {
      return NextResponse.json(
        { message: "Ticket not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ message: "Ticket Deleted" }, { status: 200 });
  } catch (error) {
    console.error("Error deleting ticket:", error);
    return NextResponse.json(
      { message: "Error", error: error.message },
      { status: 500 }
    );
  }
}

export async function GET(req, { params }) {
  try {
    await connectMongoDB();

    const { id } = await params;

    if (!id) {
      return NextResponse.json(
        { message: "Ticket ID is required" },
        { status: 400 }
      );
    }

    console.log("Searching for ticket with ID:", id);

    const foundTicket = await Ticket.findById(id);

    if (!foundTicket) {
      console.log("Ticket not found with ID:", id);
      return NextResponse.json(
        { message: "Ticket not found" },
        { status: 404 }
      );
    }

    console.log("Found ticket:", foundTicket);
    return NextResponse.json({ foundTicket }, { status: 200 });
  } catch (error) {
    console.error("Error fetching ticket:", error);
    return NextResponse.json(
      { message: "Error", error: error.message },
      { status: 500 }
    );
  }
}

export async function PUT(req, { params }) {
  try {
    await connectMongoDB();

    const { id } = await params;
    const body = await req.json();
    const ticketData = body.formData;

    if (!id) {
      return NextResponse.json(
        { message: "Ticket ID is required" },
        { status: 400 }
      );
    }

    const updateTicket = await Ticket.findByIdAndUpdate(id, {
      ...ticketData,
    });

    if (!updateTicket) {
      return NextResponse.json(
        { message: "Ticket not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        message: "Ticket Updated",
        ticket: updateTicket,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error updating ticket:", error);
    return NextResponse.json(
      { message: "Error", error: error.message },
      { status: 500 }
    );
  }
}
