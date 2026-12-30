"use server";

import { adminAction, revalidatePublic, str } from "@/lib/admin/helpers";
import { DEFAULT_SETTINGS } from "@/lib/reference-data";
import { createServiceClient, isServiceRoleConfigured } from "@/lib/supabase/service";
import { ADMIN_ROLES } from "@/lib/constants";
import type { FormState, SiteSettings } from "@/lib/types";

export async function saveSettings(section: keyof SiteSettings, _: FormState, fd: FormData): Promise<FormState> {
  return adminAction("settings", async ({ admin, db }) => {
    if (!(section in DEFAULT_SETTINGS)) return { status: "error", message: "Unknown settings section." };
    const value: Record<string, string> = {};
    for (const key of Object.keys(DEFAULT_SETTINGS[section])) value[key] = str(fd, key).slice(0, 2000);
    if (section === "social") {
      for (const [k, v] of Object.entries(value)) {
        if (v && !/^https:\/\//i.test(v)) return { status: "error", fieldErrors: { [k]: "Links must start with https://" } };
      }
    }
    const { error } = await db.from("site_settings").upsert({ key: section, value, updated_by: admin.id });
    if (error) return { status: "error", message: error.message };
    revalidatePublic();
    return { status: "success", message: "Settings saved. The website has been updated." };
  });
}

export async function removeSampleContent(_: FormState, fd: FormData): Promise<FormState> {
  return adminAction("settings", async ({ db }) => {
    if (str(fd, "confirm") !== "DELETE SAMPLES") return { status: "error", fieldErrors: { confirm: "Type DELETE SAMPLES to confirm." } };
    // Deleting an event deletes its registrations too. If somebody registered for a sample event, hide it instead.
    const { data: samples, error: readError } = await db.from("events").select("id, event_registrations(count)").eq("is_sample", true);
    if (readError) return { status: "error", message: readError.message };
    const keep = (samples ?? []).filter((e) => (e.event_registrations[0]?.count ?? 0) > 0).map((e) => e.id);
    if (keep.length) {
      const { error } = await db.from("events").update({ status: "draft", registration_open: false, is_featured: false }).in("id", keep);
      if (error) return { status: "error", message: error.message };
    }
    const remove = (samples ?? []).map((e) => e.id).filter((id) => !keep.includes(id));
    const results = await Promise.all([
      db.from("articles").delete().eq("is_sample", true).select("id"),
      db.from("events").delete().in("id", remove).select("id"),
      db.from("vendors").delete().eq("is_sample", true).select("id"),
    ]);
    const err = results.find((r) => r.error);
    if (err?.error) return { status: "error", message: err.error.message };
    revalidatePublic();
    const [a, e, v] = results.map((r) => r.data?.length ?? 0);
    return { status: "success", message: `Removed ${a} sample articles, ${e} sample events and ${v} sample vendors.${keep.length ? ` ${keep.length} sample events were hidden, not deleted, because people have registered for them.` : ""}` };
  });
}

export async function addTeamMember(_: FormState, fd: FormData): Promise<FormState> {
  return adminAction("team", async ({ db }) => {
    if (!isServiceRoleConfigured()) return { status: "error", message: "SUPABASE_SECRET_KEY is required to create logins." };
    const email = str(fd, "email").toLowerCase();
    const fullName = str(fd, "fullName");
    const role = str(fd, "role");
    const password = String(fd.get("password") ?? "");
    const errors: Record<string, string> = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = "Enter a valid email.";
    if (!ADMIN_ROLES.some((r) => r.value === role)) errors.role = "Choose a role.";
    if (password.length < 12) errors.password = "Use at least 12 characters.";
    if (Object.keys(errors).length) return { status: "error", fieldErrors: errors };

    const service = createServiceClient();
    const created = await service.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: fullName } });
    if (created.error || !created.data.user) return { status: "error", message: `Could not create login: ${created.error?.message}` };
    const { error } = await db.from("admin_users").insert({ id: created.data.user.id, email, full_name: fullName || null, role });
    if (error) return { status: "error", message: error.message };
    return { status: "success", message: `${email} can now sign in at /admin/login. Share the password with them securely and ask them to keep it private.` };
  });
}

export async function updateTeamMember(memberId: string, _: FormState, fd: FormData): Promise<FormState> {
  return adminAction("team", async ({ admin, db }) => {
    const role = str(fd, "role");
    const isActive = fd.get("isActive") === "on";
    if (!ADMIN_ROLES.some((r) => r.value === role)) return { status: "error", message: "Choose a role." };
    if (memberId === admin.id && (role !== "admin" || !isActive)) {
      return { status: "error", message: "You can't remove your own administrator access." };
    }
    const { error } = await db.from("admin_users").update({ role, is_active: isActive, full_name: str(fd, "fullName") || null }).eq("id", memberId);
    if (error) return { status: "error", message: error.message };
    return { status: "success", message: "Team member updated." };
  });
}
