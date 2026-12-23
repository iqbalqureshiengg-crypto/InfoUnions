import type { ComponentProps, ReactNode } from "react";
import { LogoSymbol } from "@/components/brand/Logo";
import { BRAND } from "@/lib/constants";
import { EARN_GROUPS, points, REWARDS, type RewardActivity } from "@/lib/rewards/config";
import { cn } from "@/lib/utils";

const TICKS = Array.from({ length: 48 }, (_, i) => i * 7.5);

/** The points coin: the unchanged iU symbol on a milled red coin. Decorative, so always put the points or name in text beside it. */
export function PointsCoin({ className }: { className?: string }) {
  return (
    <span className={cn("relative inline-flex aspect-square shrink-0 items-center justify-center", className)} aria-hidden>
      <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full">
        <circle cx="50" cy="50" r="50" className="fill-brand-dark" />
        <circle cx="50" cy="48.5" r="48.5" className="fill-brand" />
        <g className="stroke-white/40" strokeWidth="1.4">
          {TICKS.map((a) => <line key={a} x1="50" y1="2.5" x2="50" y2="7" transform={`rotate(${a} 50 48.5)`} />)}
        </g>
        <circle cx="50" cy="48.5" r="38" className="fill-ink" />
        <circle cx="50" cy="48.5" r="35" fill="none" className="stroke-white/20" strokeWidth="1" />
        <path d="M17.5 40 A33.5 33.5 0 0 1 42 16" fill="none" className="stroke-white/70" strokeWidth="2" strokeLinecap="round" />
      </svg>
      <LogoSymbol reversed title="" className="relative -mt-[3%] h-[40%] w-auto" />
    </span>
  );
}

/** The currency name set like the website's own wordmark. */
export function PointsWordmark({ className, dark }: { className?: string; dark?: boolean }) {
  const [first, second] = REWARDS.wordmark;
  return (
    <span className={cn("font-display tracking-tight", className)}>
      <span className="font-normal">{first}</span>
      <span className={cn("font-bold", dark ? "text-white" : "text-brand")}>{second}</span>
    </span>
  );
}

/** A number of points with the coin in front. */
export function PointsAmount({ children, className, coin = "h-6 w-6" }: { children: ReactNode; className?: string; coin?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2 font-display font-bold tabular-nums", className)}>
      <PointsCoin className={coin} />
      <span>{children}<span className="sr-only"> {REWARDS.currency}</span></span>
    </span>
  );
}

/** Dark surface shared by the balance card and the member card. */
export function PointsSurface({ children, className, ...rest }: ComponentProps<"div">) {
  return (
    <div {...rest} className={cn("relative isolate overflow-hidden rounded-3xl bg-ink text-white", className)}>
      <div className="absolute inset-0 -z-10 bg-linear-to-br from-ink-soft via-ink to-ink" aria-hidden />
      <div className="absolute -right-[12%] -top-[45%] -z-10 aspect-square w-[62%] max-w-[26rem] rounded-full bg-brand/45 blur-3xl" aria-hidden />
      <div className="points-rings absolute inset-0 -z-10" aria-hidden />
      <div className="points-sheen absolute inset-y-0 -left-1/2 -z-10 w-1/3" aria-hidden />
      {children}
    </div>
  );
}

/**
 * Illustration for public pages: the member card with what a few activities earn. Values come from the live settings.
 * The homepage finds the card and its labels by their data attributes and forms them from points of light.
 */
export function MemberCardVisual({ activities }: { activities: RewardActivity[] }) {
  const chips = [
    { id: "physical", label: "Attend an event", place: "left-0 top-0 sm:-left-2" },
    { id: "meeting", label: "Meet a provider", place: "right-0 top-[19%] sm:-right-2" },
    { id: "quiz", label: "Win the daily quiz", place: "bottom-0 left-[8%]" },
  ].flatMap((c) => {
    const group = EARN_GROUPS.find((g) => g.id === c.id);
    const values = activities.filter((a) => a.enabled && (group?.keys as readonly string[] | undefined)?.includes(a.key)).map((a) => a.points);
    return values.length ? [{ ...c, value: Math.max(...values), upTo: new Set(values).size > 1 }] : [];
  });
  return (
    <div className="relative mx-auto w-full max-w-[30rem] py-14">
      <PointsSurface data-member-card className="aspect-[1.586] -rotate-3 border border-white/15 p-6 shadow-2xl sm:p-8">
        <div className="flex h-full flex-col justify-between" aria-hidden>
          <PointsWordmark dark className="text-2xl sm:text-3xl" />
          <div className="flex items-end justify-between">
            <div>
              <p className="font-display text-lg font-bold">Member</p>
              <p className="text-sm text-white/65">{BRAND.name} community</p>
            </div>
            <PointsCoin className="h-24 w-24 sm:h-32 sm:w-32" />
          </div>
        </div>
      </PointsSurface>
      <ul>
        {chips.map((c, i) => (
          <li key={c.id} data-card-label className={cn("animate-fade-up absolute flex items-center gap-3 rounded-2xl bg-white py-2.5 pl-3 pr-4 text-ink shadow-card-hover", c.place)} style={{ animationDelay: `${200 + i * 150}ms` }}>
            <PointsCoin className="h-9 w-9" />
            <span><span className="block font-display font-bold leading-tight tabular-nums">{c.upTo && "Up to "}{points(c.value)}</span><span className="block text-xs text-muted">{c.label}</span></span>
          </li>
        ))}
      </ul>
    </div>
  );
}
