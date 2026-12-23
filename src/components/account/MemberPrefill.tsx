"use client";

import { useEffect, useRef } from "react";

/** Place inside a form: fills empty contact fields for signed-in members. Does nothing for other visitors. */
export function MemberPrefill() {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!/(^|;\s*)sb-[^=]*-auth-token/.test(document.cookie)) return;
    const controller = new AbortController();
    fetch("/api/member/me", { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((me: Record<string, string | null> | null) => {
        const form = ref.current?.closest("form");
        if (!me || !form) return;
        for (const [name, value] of Object.entries(me)) {
          const field = form.elements.namedItem(name);
          if (value && field instanceof HTMLInputElement && !field.value) field.value = value;
        }
      })
      .catch(() => {
        // The form works the same without it.
      });
    return () => controller.abort();
  }, []);
  return <span ref={ref} hidden />;
}
