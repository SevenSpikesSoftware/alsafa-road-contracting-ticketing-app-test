import { NextRequest, NextResponse } from "next/server";
import { authMiddleware } from "../../../libs/authMiddleware";

export async function GET(req: NextRequest) {
  try {
    const user = await authMiddleware(req);

    if (!user) {
      return NextResponse.json(
        { message: "Not authenticated" },
        { status: 401 }
      );
    }

    return NextResponse.json(
      {
        user: {
          id: user._id,
          email: user.email,
          name: user.name,
          role: user.role,
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Auth check error:", error);
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 }
    );
  }
}
