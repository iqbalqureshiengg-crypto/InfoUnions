import "server-only";
import { cache } from "react";
import { isSupabaseConfigured } from "@/lib/env";
import { createPublicClient } from "@/lib/supabase/public";

export type JobOpening = { id: string; title: string; location: string | null; employmentType: string | null; description: string };

/** The table isn't there: this version is live but its database file hasn't been run. */
export const isMissingTable = (error: { code?: string } | null | undefined) => error?.code === "PGRST205" || error?.code === "42P01";

/**
 * Open roles, newest first. Null means applications can't be saved yet, so "Join our team" stays hidden.
 * Other errors never throw, because the footer on every page uses this.
 */
export const getJobOpenings = cache(async (): Promise<JobOpening[] | null> => {
  if (!isSupabaseConfigured()) return [];
  const { data, error } = await createPublicClient()
    .from("job_openings").select("id, title, location, employment_type, description").eq("is_open", true).order("created_at", { ascending: false });
  if (isMissingTable(error)) return null;
  if (error) {
    console.error("[careers] failed to load", error.message);
    return [];
  }
  return data.map((r) => ({ id: r.id, title: r.title, location: r.location, employmentType: r.employment_type, description: r.description }));
});
