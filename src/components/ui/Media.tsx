import Image from "next/image";
import { LogoSymbol } from "@/components/brand/Logo";
import { cn } from "@/lib/utils";

/**
 * Shows an uploaded image, or an on-brand placeholder when none is set
 * (we never use stock photos that could be mistaken for real events or people).
 */
export function CoverImage({
  src,
  alt,
  label,
  className,
  sizes = "(min-width: 1024px) 33vw, 100vw",
  priority,
  variant = "dark",
}: {
  src: string | null | undefined;
  alt: string;
  label?: string;
  className?: string;
  sizes?: string;
  priority?: boolean;
  variant?: "dark" | "red" | "paper";
}) {
  if (src) {
    return (
      <div className={cn("relative overflow-hidden bg-paper", className)}>
        <Image src={src} alt={alt} fill sizes={sizes} priority={priority} className="object-cover" />
      </div>
    );
  }
  const tones = {
    dark: "bg-ink text-white",
    red: "bg-brand text-white",
    paper: "bg-paper text-ink",
  };
  return (
    <div className={cn("relative overflow-hidden", tones[variant], className)} role="img" aria-label={alt}>
      <div className={cn("absolute inset-0", variant === "paper" ? "bg-grid-light" : "bg-grid-dark")} aria-hidden />
      <div
        className={cn(
          "absolute -bottom-16 -right-10 h-56 w-56 rounded-full blur-2xl",
          variant === "red" ? "bg-ink/30" : "bg-brand/40",
        )}
        aria-hidden
      />
      <div className="absolute left-5 top-5 opacity-90">
        <LogoSymbol reversed={variant !== "paper"} className="h-7 w-auto" title="" />
      </div>
      {label && (
        <div className="absolute bottom-4 left-5 right-5 text-xs font-semibold uppercase tracking-[0.18em] opacity-80">{label}</div>
      )}
    </div>
  );
}

/** Company logo, or a monogram tile when no logo is uploaded. */
export function VendorLogo({ src, name, className }: { src: string | null | undefined; name: string; className?: string }) {
  if (src) {
    return (
      <div className={cn("relative overflow-hidden rounded-lg border border-line bg-white", className)}>
        <Image src={src} alt={`${name} logo`} fill sizes="96px" className="object-contain p-2" />
      </div>
    );
  }
  const letters = name
    .replace(/\(.*?\)/g, "")
    .split(/\s+/)
    .filter((w) => w && !/^example$/i.test(w))
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
  return (
    <div
      className={cn("flex items-center justify-center rounded-lg bg-ink font-display font-bold text-white", className)}
      aria-label={`${name} logo placeholder`}
      role="img"
    >
      {letters || "IU"}
    </div>
  );
}
