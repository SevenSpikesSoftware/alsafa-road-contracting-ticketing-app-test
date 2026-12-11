import { NextResponse } from "next/server";
import { createClient } from "../../../libs/supabase/server";

export async function POST() {
  const supabase = await createClient();
  await supabase.auth.signOut();

  return NextResponse.json(
    { message: "Logged out successfully" },
    { status: 200 }
  );
}
