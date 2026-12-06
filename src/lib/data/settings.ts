import "server-only";
import { cache } from "react";
import { isSupabaseConfigured } from "@/lib/env";
import { createPublicClient } from "@/lib/supabase/public";
import { DEFAULT_SETTINGS } from "@/lib/reference-data";
import type { SiteSettings } from "@/lib/types";

/** Loads editable website settings, falling back to defaults for any missing value. */
export const getSiteSettings = cache(async (): Promise<SiteSettings> => {
  if (!isSupabaseConfigured()) return DEFAULT_SETTINGS;
  const { data, error } = await createPublicClient().from("site_settings").select("key, value");
  if (error) {
    console.error("[settings] failed to load", error.message);
    return DEFAULT_SETTINGS;
  }
  const merged = structuredClone(DEFAULT_SETTINGS) as Record<string, Record<string, string>>;
  for (const row of data ?? []) {
    if (row.key in merged && row.value && typeof row.value === "object" && !Array.isArray(row.value)) {
      for (const [k, v] of Object.entries(row.value)) {
        if (typeof v === "string") merged[row.key][k] = v;
      }
    }
  }
  return merged as unknown as SiteSettings;
});
