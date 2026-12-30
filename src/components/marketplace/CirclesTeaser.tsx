import { ArrowRight, EyeOff, MessagesSquare, ShieldCheck } from "lucide-react";
import { ButtonLink } from "@/components/ui/Button";
import { Container, Eyebrow } from "@/components/ui/Layout";
import { BRAND, CIRCLES_NAME } from "@/lib/brand";
import { isProgrammeOn } from "@/lib/rewards/server";

const plans = [
  { icon: ShieldCheck, text: "Verified members only" },
  { icon: EyeOff, text: "Your company name can stay hidden" },
  { icon: MessagesSquare, text: "Help from peers, no sales pitches" },
];

const circles = [
  { label: "Firewalls", cx: 160, cy: 135, x: 112, y: 112 },
  { label: "Identity", cx: 280, cy: 135, x: 328, y: 112 },
  { label: "Cloud security", cx: 220, cy: 239, x: 220, y: 305 },
];

/** Announces the planned user circles. Nothing here is open yet, so it shows no members, numbers or product names. */
export async function CirclesTeaser() {
  const joinHref = (await isProgrammeOn()) ? "/account/register" : "/community#apply";
  return (
    <section id="user-circles" className="relative scroll-mt-24 overflow-hidden bg-ink py-16 text-white sm:py-24">
      <div className="bg-grid-dark absolute inset-0" aria-hidden />
      <Container className="relative grid items-center gap-12 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <Eyebrow light>Coming soon</Eyebrow>
          <h2 className="mt-4 text-4xl font-bold leading-tight text-white sm:text-6xl">
            {CIRCLES_NAME} <span className="inline-block text-xl font-medium tracking-normal text-white/60 sm:text-2xl">by {BRAND.name}</span>
          </h2>
          <p className="mt-4 font-display text-xl font-semibold sm:text-2xl">Already use it? Get more from it.</p>
          <p className="mt-4 max-w-xl text-lg leading-8 text-white/75">
            We&apos;re planning private circles where IT and security leaders who use the same technology can help each other make the most of it.
          </p>
          <ul className="mt-7 space-y-3 text-white/90">
            {plans.map((p) => (
              <li key={p.text} className="flex items-center gap-3">
                <p.icon className="h-5 w-5 shrink-0 text-white/60" aria-hidden /> {p.text}
              </li>
            ))}
          </ul>
          <ButtonLink href={joinHref} size="lg" className="mt-9">
            Join as a member <ArrowRight className="h-4 w-4" />
          </ButtonLink>
        </div>
        <svg viewBox="30 5 380 364" className="mx-auto w-full max-w-sm lg:col-span-5 lg:max-w-md" aria-hidden>
          {circles.map((c) => (
            <circle key={c.label} cx={c.cx} cy={c.cy} r="118" className="fill-white/[0.04] stroke-white/30" strokeWidth="1.5" />
          ))}
          {/* The area shared by all three circles. */}
          <circle cx="220" cy="170" r="25" className="fill-brand" />
          <text x="220" y="175" textAnchor="middle" className="fill-white font-display text-[14px] font-bold">You</text>
          {circles.map((c) => (
            <text key={c.label} x={c.x} y={c.y} textAnchor="middle" className="fill-white font-display text-[16px] font-semibold">{c.label}</text>
          ))}
        </svg>
      </Container>
    </section>
  );
}
