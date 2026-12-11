import { NextRequest, NextResponse } from "next/server";
import { createClient } from "../../../libs/supabase/server";
import { toUser } from "../../../libs/mappers";
import { serverError } from "../../../libs/apiErrors";

export async function POST(req: NextRequest) {
  try {
    const { email, password }: { email?: string; password?: string } =
      await req.json();

    if (!email || !password) {
      return NextResponse.json(
        { message: "Email and password are required" },
        { status: 400 }
      );
    }

    const supabase = await createClient();

    // Sets the Supabase session cookies on success.
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });

    if (error || !data.user) {
      return NextResponse.json(
        { message: "Invalid credentials" },
        { status: 401 }
      );
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", data.user.id)
      .single();

    if (!profile || !profile.active) {
      await supabase.auth.signOut();
      return NextResponse.json(
        { message: "Your account has been deactivated. Contact an administrator." },
        { status: 403 }
      );
    }

    return NextResponse.json(
      { message: "Login successful", user: toUser(profile) },
      { status: 200 }
    );
  } catch (error) {
    return serverError(error, "Login failed");
  }
}
