import "server-only";
import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { AuthorizationError, requireAdminAction, type AdminUser } from "@/lib/auth";
import { createSessionClient } from "@/lib/supabase/server";
import type { AdminModule } from "@/lib/constants";
import type { FormState } from "@/lib/types";

/** Runs an admin action with an authorization check and friendly error handling. */
export async function adminAction(
  module: AdminModule,
  fn: (ctx: { admin: AdminUser; db: Awaited<ReturnType<typeof createSessionClient>> }) => Promise<FormState>,
): Promise<FormState> {
  let admin: AdminUser;
  try {
    admin = await requireAdminAction(module);
  } catch (e) {
    if (e instanceof AuthorizationError) return { status: "error", message: e.message };
    throw e;
  }
  const db = await createSessionClient();
  return fn({ admin, db });
}

/** Refreshes every public page so content edits appear immediately. */
export function revalidatePublic() {
  revalidatePath("/", "layout");
}

const IMAGE_TYPES: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp", "image/avif": "avif" };

/**
 * Uploads an image to the public "media" bucket and returns its public URL.
 * Returns undefined when no file was chosen. Throws a readable message on bad input.
 */
export async function uploadImage(
  db: Awaited<ReturnType<typeof createSessionClient>>,
  file: FormDataEntryValue | null,
  folder: "articles" | "events" | "vendors" | "rewards",
): Promise<string | undefined> {
  if (!(file instanceof File) || file.size === 0) return undefined;
  const ext = IMAGE_TYPES[file.type];
  if (!ext) throw new Error("Images must be PNG, JPG, WebP or AVIF.");
  if (file.size > 5 * 1024 * 1024) throw new Error("Images must be 5 MB or smaller.");
  const path = `${folder}/${new Date().toISOString().slice(0, 7)}/${randomUUID()}.${ext}`;
  const { error } = await db.storage.from("media").upload(path, file, { contentType: file.type, upsert: false });
  if (error) throw new Error(`Image upload failed: ${error.message}`);
  return db.storage.from("media").getPublicUrl(path).data.publicUrl;
}

export const str = (fd: FormData, key: string) => String(fd.get(key) ?? "").trim();
export const optStr = (fd: FormData, key: string) => str(fd, key) || null;
export const bool = (fd: FormData, key: string) => fd.get(key) === "on" || fd.get(key) === "true";
export const isUuid = (v: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);

/** Converts "2026-12-06T10:30" typed in India time into an ISO timestamp. */
export function istToIso(local: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(local)) return null;
  return new Date(`${local}:00+05:30`).toISOString();
}

/** ISO timestamp → value for <input type="datetime-local"> in India time. */
export function isoToIstInput(iso: string | null | undefined) {
  if (!iso) return "";
  const d = new Date(new Date(iso).getTime() + 5.5 * 3600 * 1000);
  return d.toISOString().slice(0, 16);
}

/** Parses lines like "Name | Description | Extra" into arrays of trimmed parts. */
export function parseLines(text: string) {
  return text
    .split(/\r?\n/)
    .map((l) => l.split("|").map((p) => p.trim()))
    .filter((parts) => parts[0]);
}

export function dbError(message: string): FormState {
  if (message.includes("duplicate key") && message.includes("slug")) {
    return { status: "error", message: "That URL slug is already used. Please choose another.", fieldErrors: { slug: "Already in use." } };
  }
  return { status: "error", message };
}
