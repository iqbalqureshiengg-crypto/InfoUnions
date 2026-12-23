"use client";

import { useEffect, useState } from "react";
import { claimSearch } from "@/app/actions/member";
import { REWARDS } from "@/lib/rewards/config";

/**
 * Tells the server that a signed-in member looked at these results. The server
 * repeats the search and applies every rule, so this can't be used to add points.
 */
export function SearchReward({ query, category }: { query: string; category: string }) {
  const [earned, setEarned] = useState(0);
  useEffect(() => {
    if (!/(^|;\s*)sb-[^=]*-auth-token/.test(document.cookie)) return;
    const id = setTimeout(() => {
      if (document.visibilityState !== "visible") return;
      claimSearch(query, category).then((r) => setEarned(r?.points ?? 0)).catch(() => {});
    }, 3000);
    return () => clearTimeout(id);
  }, [query, category]);
  return (
    <span role="status">
      {earned > 0 && <span className="ml-2 inline-flex rounded-full bg-ink px-2.5 py-0.5 text-xs font-semibold text-white">+{earned} {REWARDS.currency}</span>}
    </span>
  );
}
