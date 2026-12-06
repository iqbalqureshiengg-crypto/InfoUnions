import { Search } from "lucide-react";
import { cn } from "@/lib/utils";

/** A plain GET form: works without JavaScript and produces shareable search URLs. */
export function MarketplaceSearchBar({
  placeholder = "What technology solution are you looking for?",
  defaultValue,
  size = "lg",
  hidden,
  className,
  dark,
}: {
  placeholder?: string;
  defaultValue?: string;
  size?: "md" | "lg";
  hidden?: Record<string, string | undefined>;
  className?: string;
  dark?: boolean;
}) {
  return (
    <form action="/marketplace/search" method="get" role="search" className={cn("w-full", className)}>
      {hidden && Object.entries(hidden).map(([k, v]) => (v ? <input key={k} type="hidden" name={k} value={v} /> : null))}
      <div
        className={cn(
          "flex items-center gap-2 rounded-xl border bg-white p-2 shadow-card focus-within:border-ink focus-within:ring-4",
          dark ? "border-white/10 focus-within:ring-white/10" : "border-line focus-within:ring-ink/5",
        )}
      >
        <Search className={cn("ml-3 shrink-0 text-muted", size === "lg" ? "h-5 w-5" : "h-4 w-4")} aria-hidden />
        <label htmlFor="marketplace-q" className="sr-only">
          Search the marketplace
        </label>
        <input
          id="marketplace-q"
          name="q"
          type="search"
          defaultValue={defaultValue}
          placeholder={placeholder}
          maxLength={100}
          className={cn("min-w-0 flex-1 bg-transparent text-ink placeholder:text-muted focus:outline-none", size === "lg" ? "py-3 text-base sm:text-lg" : "py-2 text-sm")}
        />
        <button
          type="submit"
          className={cn("shrink-0 rounded-lg bg-brand font-semibold text-white transition hover:bg-brand-dark", size === "lg" ? "px-5 py-3 text-sm sm:px-7" : "px-4 py-2 text-sm")}
        >
          Search
        </button>
      </div>
    </form>
  );
}
