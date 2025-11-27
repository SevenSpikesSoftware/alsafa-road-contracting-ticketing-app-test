import Ticket from "../../../(models)/Ticket";
import { NextResponse, NextRequest } from "next/server";
import connectMongoDB from "../../../libs/mongodb";
import { authMiddleware } from "../../../libs/authMiddleware";

function addCorsHeaders(response: any) {
  response.headers.set("Access-Control-Allow-Origin", "*");
  response.headers.set(
    "Access-Control-Allow-Methods",
    "GET, POST, PUT, DELETE, OPTIONS"
  );
  response.headers.set(
    "Access-Control-Allow-Headers",
    "Content-Type, Authorization"
  );
  return response;
}

export async function OPTIONS() {
  return addCorsHeaders(new NextResponse(null, { status: 200 }));
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectMongoDB();
    const user = await authMiddleware(req);

    if (!user) {
      return addCorsHeaders(
        NextResponse.json(
          { message: "Authentication required" },
          { status: 401 }
        )
      );
    }

    const { id } = await params;

    if (!id) {
      return addCorsHeaders(
        NextResponse.json({ message: "Ticket ID is required" }, { status: 400 })
      );
    }

    const ticket = await Ticket.findById(id);

    if (!ticket) {
      return addCorsHeaders(
        NextResponse.json({ message: "Ticket not found" }, { status: 404 })
      );
    }

    if (
      user.role !== "admin" &&
      ticket.createdBy.toString() !== user._id.toString()
    ) {
      return addCorsHeaders(
        NextResponse.json(
          { message: "You can only delete your own tickets" },
          { status: 403 }
        )
      );
    }

    await Ticket.findByIdAndDelete(id);

    return addCorsHeaders(
      NextResponse.json({ message: "Ticket Deleted" }, { status: 200 })
    );
  } catch (error: any) {
    console.error("Error deleting ticket:", error);
    return addCorsHeaders(
      NextResponse.json(
        { message: "Error", error: error.message },
        { status: 500 }
      )
    );
  }
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectMongoDB();
    const user = await authMiddleware(req);

    if (!user) {
      return addCorsHeaders(
        NextResponse.json(
          { message: "Authentication required" },
          { status: 401 }
        )
      );
    }

    const { id } = await params;

    if (!id) {
      return addCorsHeaders(
        NextResponse.json({ message: "Ticket ID is required" }, { status: 400 })
      );
    }

    let foundTicket;

    if (user.role === "admin") {
      foundTicket = await Ticket.findById(id).populate(
        "createdBy assignedTo",
        "name email"
      );
    } else if (user.role === "engineer") {
      foundTicket = await Ticket.findById(id).populate(
        "createdBy assignedTo",
        "name"
      );
    } else {
      foundTicket = await Ticket.findOne({
        _id: id,
        createdBy: user._id,
      }).populate("createdBy assignedTo", "name email");
    }

    if (!foundTicket) {
      return addCorsHeaders(
        NextResponse.json(
          { message: "Ticket not found or access denied" },
          { status: 404 }
        )
      );
    }

    return addCorsHeaders(NextResponse.json({ foundTicket }, { status: 200 }));
  } catch (error: any) {
    console.error("Error fetching ticket:", error);
    return addCorsHeaders(
      NextResponse.json(
        { message: "Error", error: error.message },
        { status: 500 }
      )
    );
  }
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectMongoDB();
    const user = await authMiddleware(req);

    if (!user) {
      return addCorsHeaders(
        NextResponse.json(
          { message: "Authentication required" },
          { status: 401 }
        )
      );
    }

    const { id } = await params;
    const body = await req.json();
    const ticketData = body.formData;

    if (!id) {
      return addCorsHeaders(
        NextResponse.json({ message: "Ticket ID is required" }, { status: 400 })
      );
    }

    const existingTicket = await Ticket.findById(id);

    if (!existingTicket) {
      return addCorsHeaders(
        NextResponse.json({ message: "Ticket not found" }, { status: 404 })
      );
    }

    if (user.role === "admin") {
    } else if (user.role === "engineer") {
      const allowedFields = ["status", "progress", "assignedTo"];
      const updateFields = Object.keys(ticketData);
      const hasUnauthorizedFields = updateFields.some(
        (field) => !allowedFields.includes(field)
      );

      if (hasUnauthorizedFields) {
        return addCorsHeaders(
          NextResponse.json(
            {
              message:
                "Engineers can only update status, progress, and assignment",
            },
            { status: 403 }
          )
        );
      }
    } else {
      if (existingTicket.createdBy.toString() !== user._id.toString()) {
        return addCorsHeaders(
          NextResponse.json(
            { message: "You can only update your own tickets" },
            { status: 403 }
          )
        );
      }

      const allowedFields = [
        "title",
        "description",
        "category",
        "country",
        "location",
      ];
      const updateFields = Object.keys(ticketData);
      const hasUnauthorizedFields = updateFields.some(
        (field) => !allowedFields.includes(field)
      );

      if (hasUnauthorizedFields) {
        return addCorsHeaders(
          NextResponse.json(
            {
              message:
                "You can only update title, description, category, country, and location",
            },
            { status: 403 }
          )
        );
      }
    }

    const updatedTicket = await Ticket.findByIdAndUpdate(id, ticketData, {
      new: true,
      runValidators: true,
    }).populate("createdBy assignedTo", "name email");

    return addCorsHeaders(
      NextResponse.json(
        {
          message: "Ticket Updated",
          ticket: updatedTicket,
        },
        { status: 200 }
      )
    );
  } catch (error: any) {
    console.error("Error updating ticket:", error);
    return addCorsHeaders(
      NextResponse.json(
        { message: "Error", error: error.message },
        { status: 500 }
      )
    );
  }
}
