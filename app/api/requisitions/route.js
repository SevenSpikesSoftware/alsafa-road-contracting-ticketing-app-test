import Requisition from "../../(models)/Requisition";
import { NextResponse } from "next/server";
import connectMongoDB from "../../libs/mongodb";
import { requireAuth, authMiddleware } from "../../libs/authMiddleware";

export const POST = requireAuth(async (req) => {
  try {
    await connectMongoDB();
    const body = await req.json();
    const requisitionData = body;

    requisitionData.requestedBy = req.user._id;
    requisitionData.staffName = req.user.name;
    requisitionData.emailId = req.user.email;
    requisitionData.department = req.user.department || "ADMINISTRATION";

    const requisition = await Requisition.create(requisitionData);

    return NextResponse.json(
      {
        message: "Requisition Created Successfully",
        requisition: requisition,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error creating requisition:", error);
    return NextResponse.json(
      { message: "Error creating requisition", error: error.message },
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

    let requisitions;

    if (
      user.role === "admin" ||
      user.role === "procurement_officer" ||
      user.role === "manager"
    ) {
      requisitions = await Requisition.find({ active: true })
        .populate("requestedBy", "name email")
        .sort({ createdAt: -1 });
    } else if (user.role === "supervisor") {
      requisitions = await Requisition.find({
        department: user.department,
        active: true,
      })
        .populate("requestedBy", "name email")
        .sort({ createdAt: -1 });
    } else {
      requisitions = await Requisition.find({
        requestedBy: user._id,
        active: true,
      })
        .populate("requestedBy", "name email")
        .sort({ createdAt: -1 });
    }

    return NextResponse.json({ requisitions }, { status: 200 });
  } catch (error) {
    console.error("Error fetching requisitions:", error);
    return NextResponse.json(
      { message: "Error fetching requisitions", error: error.message },
      { status: 500 }
    );
  }
}
