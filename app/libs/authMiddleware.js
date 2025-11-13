import jwt from "jsonwebtoken";
import { NextResponse } from "next/server";
import User from "../(models)/User";
import connectMongoDB from "./mongodb";

export const authMiddleware = async (request) => {
  try {
    const token = request.cookies.get("token")?.value;

    if (!token) {
      return null;
    }

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || "your-secret-key"
    );

    await connectMongoDB();
    const user = await User.findById(decoded.userId).select("-password");

    if (!user || !user.active) {
      return null;
    }

    return user;
  } catch (error) {
    console.error("Auth middleware error:", error);
    return null;
  }
};

export const requireAuth = (handler) => {
  return async (request, context) => {
    const user = await authMiddleware(request);

    if (!user) {
      return NextResponse.json(
        { message: "Authentication required" },
        { status: 401 }
      );
    }

    request.user = user;
    return handler(request, context);
  };
};

export const requireRole = (roles, handler) => {
  return async (request, context) => {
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

    request.user = user;
    return handler(request, context);
  };
};
