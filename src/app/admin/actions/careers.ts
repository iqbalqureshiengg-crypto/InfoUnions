"use server";

import { revalidatePath } from "next/cache";
import { adminAction, bool, optStr, revalidatePublic, str } from "@/lib/admin/helpers";
import { JOB_STATUSES } from "@/lib/constants";
import type { FormState } from "@/lib/types";

const FAILED: FormState = { status: "error", message: "That couldn't be saved. Please try again." };

export async function saveJobOpening(id: string | null, _: FormState, fd: FormData): Promise<FormState> {
  return adminAction("careers", async ({ db }) => {
    const row = { title: str(fd, "title"), location: optStr(fd, "location"), employment_type: optStr(fd, "employmentType"), description: str(fd, "description"), is_open: bool(fd, "isOpen") };
    const errors: Record<string, string> = {};
    if (row.title.length < 2) errors.title = "Enter the job title.";
    if (row.description.length < 20) errors.description = "Describe the role in at least 20 characters.";
    if (Object.keys(errors).length) return { status: "error", message: "Please correct the highlighted fields.", fieldErrors: errors };
    const { error } = id ? await db.from("job_openings").update(row).eq("id", id) : await db.from("job_openings").insert(row);
    if (error) return FAILED;
    revalidatePublic();
    return { status: "success", message: row.is_open ? "Saved. The role is on the website." : "Saved. The role is hidden from the website." };
  });
}

export async function deleteJobOpening(id: string, _: FormState, fd: FormData): Promise<FormState> {
  return adminAction("careers", async ({ db }) => {
    if (!bool(fd, "confirm")) return { status: "error", fieldErrors: { confirm: "Tick this to delete the role." } };
    const { error } = await db.from("job_openings").delete().eq("id", id);
    if (error) return FAILED;
    revalidatePublic();
    return { status: "success" };
  });
}

export async function reviewJobApplication(id: string, _: FormState, fd: FormData): Promise<FormState> {
  return adminAction("careers", async ({ admin, db }) => {
    const status = str(fd, "status");
    if (!JOB_STATUSES.some((s) => s === status)) return { status: "error", fieldErrors: { status: "Choose a status." } };
    const { error } = await db.from("job_applications").update({ status, review_notes: optStr(fd, "notes"), reviewed_by: admin.id, reviewed_at: new Date().toISOString() }).eq("id", id);
    if (error) return FAILED;
    revalidatePath("/admin", "layout");
    return { status: "success", message: "Saved." };
  });
}

/** For applicants who ask us to erase their details. Removes the CV first, so a file is never left without its record. */
export async function deleteJobApplication(id: string, _: FormState, fd: FormData): Promise<FormState> {
  return adminAction("careers", async ({ db }) => {
    if (!bool(fd, "confirm")) return { status: "error", fieldErrors: { confirm: "Tick this to delete the application." } };
    const { data } = await db.from("job_applications").select("cv_path").eq("id", id).maybeSingle();
    if (data?.cv_path && (await db.storage.from("applications").remove([data.cv_path])).error) return { status: "error", message: "The CV couldn't be deleted, so nothing was removed. Please try again." };
    const { error } = await db.from("job_applications").delete().eq("id", id);
    if (error) return FAILED;
    revalidatePath("/admin", "layout");
    return { status: "success" };
  });
}
