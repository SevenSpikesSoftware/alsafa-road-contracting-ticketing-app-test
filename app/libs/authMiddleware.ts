import { NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "./supabase/server";
import { toUser } from "./mappers";
import { IUser } from "../types";

export interface AuthContext {
  supabase: SupabaseClient;
  user: IUser;
}

/**
 * Returns the signed-in user's profile and a Supabase client acting as them,
 * or null when nobody is signed in or the account is deactivated.
 */
export async function getAuthContext(): Promise<AuthContext | null> {
  const supabase = await createClient();

  const {
    data: { user: authUser },
  } = await supabase.auth.getUser();

  if (!authUser) return null;

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", authUser.id)
    .single();

  if (error || !profile || !profile.active) return null;

  return { supabase, user: toUser(profile) };
}

export function unauthorized() {
  return NextResponse.json(
    { message: "Authentication required" },
    { status: 401 }
  );
}
