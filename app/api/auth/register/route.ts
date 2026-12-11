import { NextRequest, NextResponse } from "next/server";
import { createClient } from "../../../libs/supabase/server";
import { serverError } from "../../../libs/apiErrors";

/**
 * Self sign-up. Every new account starts with the "user" role; the database
 * ignores any role sent from the browser. An admin promotes users by
 * changing profiles.role.
 */
export async function POST(req: NextRequest) {
  try {
    const { name, email, password } = await req.json();

    if (!name || !email || !password) {
      return NextResponse.json(
        { message: "Name, email, and password are required" },
        { status: 400 }
      );
    }

    if (String(password).length < 6) {
      return NextResponse.json(
        { message: "Password must be at least 6 characters" },
        { status: 400 }
      );
    }

    const supabase = await createClient();

    const { data, error } = await supabase.auth.signUp({
      email: String(email).trim().toLowerCase(),
      password,
      options: { data: { name: String(name).trim() } },
    });

    if (error || !data.user) {
      const exists = error?.code === "user_already_exists" || error?.status === 422;
      return NextResponse.json(
        { message: exists ? "User already exists" : error?.message || "Registration failed" },
        { status: 400 }
      );
    }

    // When email confirmation is off, signUp also signs the new user in.
    // The register page sends people to /login, so end that session.
    if (data.session) {
      await supabase.auth.signOut();
    }

    return NextResponse.json(
      {
        message: data.session
          ? "User created successfully"
          : "User created successfully. Check your email to confirm your account.",
        user: { id: data.user.id, email: data.user.email, name, role: "user" },
      },
      { status: 201 }
    );
  } catch (error) {
    return serverError(error, "Registration failed");
  }
}
