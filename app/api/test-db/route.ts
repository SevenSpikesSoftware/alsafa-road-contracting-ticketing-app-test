import { NextResponse } from "next/server";
import { createClient } from "../../libs/supabase/server";

// Health check: confirms the app can reach Supabase.
export async function GET() {
  try {
    const supabase = await createClient();
    const { error } = await supabase
      .from("profiles")
      .select("id", { count: "exact", head: true });

    if (error) throw error;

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
        error: error?.message,
        code: error?.code,
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}
