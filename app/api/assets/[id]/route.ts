import { NextRequest, NextResponse } from "next/server";
import Asset from "../../../(models)/Assets";
import connectMongoDB from "../../../libs/mongodb";
import { requireAuth } from "../../../libs/authMiddleware";

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
): Promise<NextResponse> {
  try {
    await connectMongoDB();
    const { id } = params;

    const asset = await Asset.findById(id).populate(
      "createdBy assignedTo assignedBy lastUpdatedBy",
      "name email"
    );

    if (!asset) {
      return NextResponse.json({ message: "Asset not found" }, { status: 404 });
    }

    return NextResponse.json({ asset }, { status: 200 });
  } catch (error: any) {
    console.error("Error fetching asset:", error);
    return NextResponse.json(
      { message: "Error fetching asset", error: error.message },
      { status: 500 }
    );
  }
}

export const PUT = requireAuth(
  async (
    req: NextRequest,
    { params }: { params: { id: string } }
  ): Promise<NextResponse> => {
    try {
      await connectMongoDB();
      const { id } = params;
      const body = await req.json();
      const { formData } = body;

      const updateData = {
        ...formData,
        lastUpdatedBy: (req as any).user._id,
      };

      const asset = await Asset.findByIdAndUpdate(id, updateData, {
        new: true,
        runValidators: true,
      }).populate(
        "createdBy assignedTo assignedBy lastUpdatedBy",
        "name email"
      );

      if (!asset) {
        return NextResponse.json(
          { message: "Asset not found" },
          { status: 404 }
        );
      }

      return NextResponse.json(
        { message: "Asset Updated Successfully", asset },
        { status: 200 }
      );
    } catch (error: any) {
      console.error("Error updating asset:", error);
      return NextResponse.json(
        { message: "Error updating asset", error: error.message },
        { status: 500 }
      );
    }
  }
);

export const DELETE = requireAuth(
  async (
    req: NextRequest,
    { params }: { params: { id: string } }
  ): Promise<NextResponse> => {
    try {
      await connectMongoDB();
      const { id } = params;
      const user = (req as any).user;

      if (user.role !== "admin") {
        return NextResponse.json(
          { message: "Unauthorized. Only admins can delete assets." },
          { status: 403 }
        );
      }

      const asset = await Asset.findByIdAndUpdate(
        id,
        { active: false, lastUpdatedBy: user._id },
        { new: true }
      );

      if (!asset) {
        return NextResponse.json(
          { message: "Asset not found" },
          { status: 404 }
        );
      }

      return NextResponse.json(
        { message: "Asset Deleted Successfully" },
        { status: 200 }
      );
    } catch (error: any) {
      console.error("Error deleting asset:", error);
      return NextResponse.json(
        { message: "Error deleting asset", error: error.message },
        { status: 500 }
      );
    }
  }
);
