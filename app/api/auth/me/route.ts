import { NextResponse } from "next/server";
import { getAuthContext } from "../../../libs/authMiddleware";
import { serverError } from "../../../libs/apiErrors";

export async function GET() {
  try {
    const auth = await getAuthContext();

    if (!auth) {
      return NextResponse.json(
        { message: "Not authenticated" },
        { status: 401 }
      );
    }

    return NextResponse.json({ user: auth.user }, { status: 200 });
  } catch (error) {
    return serverError(error, "Auth check failed");
  }
}
