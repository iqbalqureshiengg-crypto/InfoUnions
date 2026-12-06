import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { isSupabaseConfigured } from "@/lib/env";
import { createSessionClient } from "@/lib/supabase/server";
import { ROLE_ACCESS, type AdminModule, type AdminRole } from "@/lib/constants";

export type AdminUser = { id: string; email: string; fullName: string | null; role: AdminRole };

/**
 * Returns the signed-in team member, or null.
 * Uses getUser(), which verifies the login with Supabase on every request
 * (cookies alone are never trusted for authorization).
 */
export const getCurrentAdmin = cache(async (): Promise<AdminUser | null> => {
  if (!isSupabaseConfigured()) return null;
  const supabase = await createSessionClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data } = await supabase
    .from("admin_users")
    .select("id, email, full_name, role, is_active")
    .eq("id", user.id)
    .maybeSingle();
  if (!data || !data.is_active) return null;
  return { id: data.id, email: data.email, fullName: data.full_name, role: data.role as AdminRole };
});

export function canAccess(role: AdminRole, module: AdminModule) {
  return (ROLE_ACCESS[module] as readonly AdminRole[]).includes(role);
}

/** For admin pages: sends visitors to the login page and blocks roles without access. */
export async function requireAdminPage(module: AdminModule): Promise<AdminUser> {
  const admin = await getCurrentAdmin();
  if (!admin) redirect("/admin/login");
  if (!canAccess(admin.role, module)) redirect("/admin?denied=1");
  return admin;
}

export class AuthorizationError extends Error {}

/** For admin Server Actions and API routes: throws if not allowed. */
export async function requireAdminAction(module: AdminModule): Promise<AdminUser> {
  const admin = await getCurrentAdmin();
  if (!admin || !canAccess(admin.role, module)) {
    throw new AuthorizationError("You do not have permission to do this.");
  }
  return admin;
}
