import { NextResponse } from "next/server";
import type { PostgrestError } from "@supabase/supabase-js";

/**
 * Turns a Supabase/Postgres error into an HTTP response with a readable
 * message. Permission messages raised by the database triggers are passed
 * through as-is, since they are written for end users.
 */
export function dbError(error: PostgrestError | null, fallback = "Request failed") {
  const code = error?.code ?? "";
  const message = error?.message ?? fallback;

  // No row matched: either it doesn't exist or row-level security hides it.
  if (code === "PGRST116") {
    return NextResponse.json({ message: "Not found or access denied" }, { status: 404 });
  }

  if (code === "42501") {
    const friendly = message.includes("row-level security")
      ? "You do not have permission to do that"
      : message;
    return NextResponse.json({ message: friendly }, { status: 403 });
  }

  // 22xxx = invalid data (bad enum value, bad date...), 23xxx = constraint failed.
  if (code.startsWith("22") || code.startsWith("23")) {
    return NextResponse.json({ message, error: error?.details }, { status: 400 });
  }

  console.error("Database error:", error);
  return NextResponse.json({ message: fallback, error: message }, { status: 500 });
}

export function serverError(error: unknown, fallback = "Internal server error") {
  console.error(fallback, error);
  return NextResponse.json(
    { message: fallback, error: error instanceof Error ? error.message : String(error) },
    { status: 500 }
  );
}
