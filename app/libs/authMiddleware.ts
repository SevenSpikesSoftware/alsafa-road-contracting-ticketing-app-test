import jwt from "jsonwebtoken";
import { NextRequest, NextResponse } from "next/server";
import User from "../(models)/User";
import connectMongoDB from "./mongodb";
import { IUser } from "../types";

interface JWTPayload {
  userId: string;
  email: string;
  role: string;
  name: string;
}

export const authMiddleware = async (
  request: NextRequest
): Promise<IUser | null> => {
  try {
    const token = request.cookies.get("token")?.value;

    if (!token) {
      return null;
    }

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || "your-secret-key"
    ) as JWTPayload;

    await connectMongoDB();
    const user = await User.findById(decoded.userId).select("-password");

    if (!user || !user.active) {
      return null;
    }

    return {
      _id: (user._id as any).toString(),
      name: user.name,
      email: user.email,
      role: user.role,
      department: user.department,
      active: user.active,
      createdAt: (user as any).createdAt,
      updatedAt: (user as any).updatedAt,
    };
  } catch (error) {
    console.error("Auth middleware error:", error);
    return null;
  }
};

type AuthenticatedHandler = (
  request: NextRequest & { user: IUser }
) => Promise<NextResponse>;

export const requireAuth = (handler: AuthenticatedHandler) => {
  return async (request: NextRequest): Promise<NextResponse> => {
    const user = await authMiddleware(request);

    if (!user) {
      return NextResponse.json(
        { message: "Authentication required" },
        { status: 401 }
      );
    }

    // Add user to request object
    (request as any).user = user;
    return handler(request as NextRequest & { user: IUser });
  };
};

export const requireRole = (
  roles: string | string[],
  handler: AuthenticatedHandler
) => {
  return async (request: NextRequest): Promise<NextResponse> => {
    const user = await authMiddleware(request);

    if (!user) {
      return NextResponse.json(
        { message: "Authentication required" },
        { status: 401 }
      );
    }

    const userRoles = Array.isArray(roles) ? roles : [roles];
    if (!userRoles.includes(user.role)) {
      return NextResponse.json(
        { message: "Insufficient permissions" },
        { status: 403 }
      );
    }

    (request as any).user = user;
    return handler(request as NextRequest & { user: IUser });
  };
};
