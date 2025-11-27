import { NextResponse } from "next/server";
import connectMongoDB from "../../libs/mongodb";

export async function GET() {
  try {
    console.log("Attempting to connect to MongoDB...");
    await connectMongoDB();
    console.log("MongoDB connection successful!");

    return NextResponse.json(
      {
        message: "Database connection successful",
        timestamp: new Date().toISOString(),
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error("Database connection failed:", error);
    return NextResponse.json(
      {
        message: "Database connection failed",
        error: error.message,
        code: error.code,
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}
