import Requisition from "../../../(models)/Requisition";
import { NextResponse, NextRequest } from "next/server";
import connectMongoDB from "../../../libs/mongodb";
import { authMiddleware } from "../../../libs/authMiddleware";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectMongoDB();
    const user = await authMiddleware(req);

    if (!user) {
      return NextResponse.json(
        { message: "Authentication required" },
        { status: 401 }
      );
    }

    const { id } = await params;

    if (!id) {
      return NextResponse.json(
        { message: "Requisition ID is required" },
        { status: 400 }
      );
    }

    let requisition;

    if (user.role === "admin") {
      requisition = await Requisition.findById(id).populate(
        "requestedBy",
        "name email department"
      );
    } else if (user.role === "engineer") {
      requisition = await Requisition.findOne({
        _id: id,
        department: user.department,
      }).populate("requestedBy", "name email department");
    } else {
      requisition = await Requisition.findOne({
        _id: id,
        requestedBy: user._id,
      }).populate("requestedBy", "name email department");
    }

    if (!requisition) {
      return NextResponse.json(
        { message: "Requisition not found or access denied" },
        { status: 404 }
      );
    }

    return NextResponse.json({ requisition }, { status: 200 });
  } catch (error: any) {
    console.error("Error fetching requisition:", error);
    return NextResponse.json(
      { message: "Error fetching requisition", error: error.message },
      { status: 500 }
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
      return NextResponse.json(
        { message: "Authentication required" },
        { status: 401 }
      );
    }

    const { id } = await params;
    const body = await req.json();

    if (!id) {
      return NextResponse.json(
        { message: "Requisition ID is required" },
        { status: 400 }
      );
    }

    const existingRequisition = await Requisition.findById(id);

    if (!existingRequisition) {
      return NextResponse.json(
        { message: "Requisition not found" },
        { status: 404 }
      );
    }

    if (user.role === "admin") {
    } else if (
      user.role === "engineer" &&
      existingRequisition.department === user.department
    ) {
    } else if (
      existingRequisition.requestedBy.toString() === user._id.toString()
    ) {
      if (existingRequisition.status !== "DRAFT") {
        return NextResponse.json(
          { message: "Can only edit draft requisitions" },
          { status: 403 }
        );
      }
    } else {
      return NextResponse.json({ message: "Access denied" }, { status: 403 });
    }

    const updatedRequisition = await Requisition.findByIdAndUpdate(id, body, {
      new: true,
      runValidators: true,
    }).populate("requestedBy", "name email department");

    return NextResponse.json(
      {
        message: "Requisition updated successfully",
        requisition: updatedRequisition,
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error("Error updating requisition:", error);
    return NextResponse.json(
      { message: "Error updating requisition", error: error.message },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectMongoDB();
    const user = await authMiddleware(req);

    if (!user) {
      return NextResponse.json(
        { message: "Authentication required" },
        { status: 401 }
      );
    }

    const { id } = await params;

    if (!id) {
      return NextResponse.json(
        { message: "Requisition ID is required" },
        { status: 400 }
      );
    }

    const requisition = await Requisition.findById(id);

    if (!requisition) {
      return NextResponse.json(
        { message: "Requisition not found" },
        { status: 404 }
      );
    }

    if (
      user.role !== "admin" &&
      requisition.requestedBy.toString() !== user._id.toString()
    ) {
      return NextResponse.json(
        { message: "You can only delete your own requisitions" },
        { status: 403 }
      );
    }

    await Requisition.findByIdAndUpdate(id, { active: false });

    return NextResponse.json(
      { message: "Requisition deleted successfully" },
      { status: 200 }
    );
  } catch (error: any) {
    console.error("Error deleting requisition:", error);
    return NextResponse.json(
      { message: "Error deleting requisition", error: error.message },
      { status: 500 }
    );
  }
}
