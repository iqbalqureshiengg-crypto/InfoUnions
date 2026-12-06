import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";
import { supabaseUrl } from "@/lib/env";

/**
 * The privileged "service role" client. It bypasses Row Level Security, so it
 * is ONLY used on the server for:
 *   - saving public form submissions after validation and spam checks
 *   - the rate limiter
 *   - creating team member logins
 * It must never be imported into a client component ("server-only" enforces this).
 */
export function isServiceRoleConfigured() {
  return Boolean(supabaseUrl && (process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY));
}

export function createServiceClient() {
  const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !key) {
    throw new Error("Supabase secret key is not configured.");
  }
  return createClient<Database>(supabaseUrl, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
