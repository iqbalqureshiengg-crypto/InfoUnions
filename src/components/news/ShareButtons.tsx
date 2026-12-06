"use client";

import { useState } from "react";
import { Check, Link2, Mail, MessageCircle } from "lucide-react";
import { SocialIcon } from "@/components/layout/SocialIcons";

export function ShareButtons({ url, title }: { url: string; title: string }) {
  const [copied, setCopied] = useState(false);
  const u = encodeURIComponent(url);
  const t = encodeURIComponent(title);
  const links = [
    { label: "Share on LinkedIn", href: `https://www.linkedin.com/sharing/share-offsite/?url=${u}`, icon: <SocialIcon name="linkedin" className="h-4 w-4" /> },
    { label: "Share on X", href: `https://x.com/intent/post?url=${u}&text=${t}`, icon: <SocialIcon name="x" className="h-4 w-4" /> },
    { label: "Share on WhatsApp", href: `https://wa.me/?text=${t}%20${u}`, icon: <MessageCircle className="h-4 w-4" /> },
    { label: "Share by email", href: `mailto:?subject=${t}&body=${u}`, icon: <Mail className="h-4 w-4" /> },
  ];
  const btn = "flex h-10 w-10 items-center justify-center rounded-full border border-line text-ink transition hover:border-ink hover:bg-ink hover:text-white";
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="mr-1 text-xs font-semibold uppercase tracking-wider text-muted">Share</span>
      {links.map((l) => (
        <a key={l.label} href={l.href} target="_blank" rel="noopener noreferrer" aria-label={l.label} title={l.label} className={btn}>
          {l.icon}
        </a>
      ))}
      <button
        type="button"
        className={btn}
        aria-label="Copy link"
        title="Copy link"
        onClick={async () => {
          await navigator.clipboard.writeText(url);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        }}
      >
        {copied ? <Check className="h-4 w-4" /> : <Link2 className="h-4 w-4" />}
      </button>
    </div>
  );
}
