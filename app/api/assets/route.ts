import { NextRequest, NextResponse } from "next/server";
import Asset from "../../(models)/Assets";
import connectMongoDB from "../../libs/mongodb";
import { requireAuth, authMiddleware } from "../../libs/authMiddleware";

export const POST = requireAuth(
  async (req: NextRequest): Promise<NextResponse> => {
    try {
      await connectMongoDB();

      const body = await req.json();
      const { formData } = body;

      if (!formData.assetNumber) {
        const lastAsset = await Asset.findOne().sort({ createdAt: -1 });
        const lastNumber = lastAsset?.assetNumber
          ? parseInt(lastAsset.assetNumber.split("-")[1])
          : 0;
        formData.assetNumber = `AST-${String(lastNumber + 1).padStart(6, "0")}`;
      }

      const assetData: any = {
        ...formData,
        createdBy: (req as any).user._id,
        lastUpdatedBy: (req as any).user._id,
      };

      if (
        !formData.isAssigned ||
        !formData.assignedTo ||
        formData.assignedTo === "1"
      ) {
        delete assetData.assignedTo;
        delete assetData.assignedBy;
        delete assetData.assignedDate;
        assetData.isAssigned = false;
      }

      const asset = await Asset.create(assetData);

      return NextResponse.json(
        { message: "Asset Created Successfully", asset },
        { status: 201 }
      );
    } catch (error: any) {
      console.error("Error creating asset:", error);
      return NextResponse.json(
        { message: "Error creating asset", error: error.message },
        { status: 500 }
      );
    }
  }
);

export async function GET(req: NextRequest): Promise<NextResponse> {
  try {
    await connectMongoDB();
    const user = await authMiddleware(req);

    if (!user) {
      return NextResponse.json(
        { message: "Authentication required" },
        { status: 401 }
      );
    }

    let assets;

    if (user.role === "admin") {
      assets = await Asset.find({ active: true })
        .populate("createdBy assignedTo assignedBy", "name email")
        .sort({ createdAt: -1 });
    } else if (user.role === "engineer") {
      assets = await Asset.find({
        active: true,
        department: user.department,
      })
        .populate("createdBy assignedTo", "name email")
        .sort({ createdAt: -1 });
    } else {
      assets = await Asset.find({
        active: true,
        assignedTo: user._id,
      })
        .populate("createdBy", "name")
        .sort({ createdAt: -1 });
    }

    return NextResponse.json({ assets }, { status: 200 });
  } catch (error: any) {
    console.error("Error fetching assets:", error);
    return NextResponse.json(
      { message: "Error fetching assets", error: error.message },
      { status: 500 }
    );
  }
}
