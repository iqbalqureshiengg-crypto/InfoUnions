"use client";

import { useEffect } from "react";

/** Reports one visit to a provider's profile, once it has been open for two seconds. */
export function CountView({ vendorId }: { vendorId: string }) {
  useEffect(() => {
    const t = setTimeout(() => {
      fetch("/api/vendor-view", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ vendorId }), keepalive: true }).catch(() => {});
    }, 2000);
    return () => clearTimeout(t);
  }, [vendorId]);
  return null;
}
