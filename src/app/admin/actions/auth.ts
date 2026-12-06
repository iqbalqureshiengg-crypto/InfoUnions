"use server";

import { redirect } from "next/navigation";
import { createSessionClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import { rateLimit } from "@/lib/security";
import { email as emailSchema } from "@/lib/validation";
import type { FormState } from "@/lib/types";

export async function signIn(_: FormState, formData: FormData): Promise<FormState> {
  if (!isSupabaseConfigured()) return { status: "error", message: "Supabase is not configured yet. See docs/SETUP.md." };
  if (!(await rateLimit("admin-login", 10, 15 * 60))) {
    return { status: "error", message: "Too many sign-in attempts. Please wait 15 minutes and try again." };
  }
  const email = emailSchema.safeParse(formData.get("email"));
  const password = String(formData.get("password") ?? "");
  if (!email.success || !password) return { status: "error", message: "Enter your email and password." };

  const supabase = await createSessionClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email: email.data, password });
  if (error || !data.user) return { status: "error", message: "Incorrect email or password." };

  const { data: admin } = await supabase.from("admin_users").select("is_active").eq("id", data.user.id).maybeSingle();
  if (!admin?.is_active) {
    await supabase.auth.signOut();
    return { status: "error", message: "This account does not have access to the InfoUnions dashboard." };
  }
  redirect("/admin");
}

export async function signOut() {
  const supabase = await createSessionClient();
  await supabase.auth.signOut();
  redirect("/admin/login");
}
