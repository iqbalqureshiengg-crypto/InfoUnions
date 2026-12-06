import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";
import { supabasePublishableKey, supabaseUrl } from "@/lib/env";

/**
 * A read-only client for public pages. It never reads cookies, so pages that
 * use it can be cached and served very quickly. Row Level Security limits it
 * to published content only.
 */
export function createPublicClient() {
  return createClient<Database>(supabaseUrl, supabasePublishableKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
