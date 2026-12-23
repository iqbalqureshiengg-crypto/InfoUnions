import "server-only";
import { cache } from "react";
import { isSupabaseConfigured } from "@/lib/env";
import { createPublicClient } from "@/lib/supabase/public";
import { createServiceClient, isServiceRoleConfigured } from "@/lib/supabase/service";
import type { Database } from "@/lib/supabase/database.types";
import type { FormState } from "@/lib/types";
import type { RedemptionOption, RewardActivity, RewardSettings } from "./config";

export type RewardsConfig = { settings: RewardSettings; activities: RewardActivity[]; options: RedemptionOption[] };

/**
 * The programme's rules. Returns null when the database isn't connected or the
 * rewards migrations haven't been run yet, so the rest of the site keeps working.
 */
export const getRewardsConfig = cache(async (): Promise<RewardsConfig | null> => {
  if (!isSupabaseConfigured()) return null;
  const db = createPublicClient();
  const [settings, activities, options] = await Promise.all([
    db.from("reward_settings").select("*").maybeSingle(),
    db.from("reward_activities").select("*").order("sort_order"),
    db.from("redemption_options").select("*").order("sort_order"),
  ]);
  if (settings.error || activities.error || options.error || !settings.data) {
    console.error("[rewards] configuration not available", settings.error?.message ?? activities.error?.message ?? options.error?.message ?? "no settings row");
    return null;
  }
  return { settings: settings.data, activities: activities.data, options: options.data };
});

export async function isProgrammeOn() {
  return Boolean((await getRewardsConfig())?.settings.programme_enabled);
}

type Functions = Database["public"]["Functions"];
export type RewardsFunction = Extract<keyof Functions, `rewards_${string}` | `members_${string}`>;
/** Generated types don't know that database arguments may be null. */
type Nullable<T> = { [K in keyof T]: T[K] | null };
type Result<F extends RewardsFunction> = { ok: true; data: Functions[F]["Returns"] } | { ok: false; message: string };

/**
 * Calls one of the rewards_* or members_* database functions, which hold all reward and membership logic.
 * Errors raised on purpose (code P0001) are written for people and passed on;
 * anything else is logged and replaced with a general message.
 */
export async function callRewards<F extends RewardsFunction>(fn: F, args: Nullable<Functions[F]["Args"]>): Promise<Result<F>> {
  if (!isServiceRoleConfigured()) return { ok: false, message: "The database isn't connected yet." };
  const { data, error } = await createServiceClient().rpc(fn, args as never);
  if (error) {
    if (error.code === "P0001") return { ok: false, message: error.message };
    console.error(`[rewards] ${fn} failed`, error.code, error.message);
    return { ok: false, message: "Something went wrong on our side. Please try again in a few minutes." };
  }
  return { ok: true, data: data as Functions[F]["Returns"] };
}

export const failed = (r: { ok: false; message: string }): FormState => ({ status: "error", message: r.message });

/** Shape returned by functions that may credit points. */
export type CreditResult = { awarded?: boolean; reason?: string; points?: number; eligible?: boolean };
