"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Pause, Play } from "lucide-react";
import { SampleBadge } from "@/components/ui/Badge";
import { cn } from "@/lib/utils";
import { anton } from "./fonts";
import { SCENE_SOLUTIONS } from "./solutions";
import type { SectionName, Stage } from "./stage";
import styles from "./scene.module.css";

export type SceneEvent = { id: string; href: string; day: string; date: string; title: string; place: string; summary: string | null; isSample: boolean };
export type SceneArticle = { id: string; href: string; title: string; meta: string; isSample: boolean };
export type HomeSceneProps = {
  hero: { title: string; text: string };
  categories: Array<{ slug: string; name: string }>;
  events: SceneEvent[];
  /** Left out until the rewards programme is switched on. */
  points: { wordmark: ReactNode; text: string; card: ReactNode } | null;
  articles: SceneArticle[];
  /** href: where technology leaders sign up. */
  join: { eyebrow: string; title: string; text: string; href: string };
};

const searchHref = (slug: string) => `/marketplace/search?category=${slug}`;

export function HomeScene({ hero, categories, events, points, articles, join }: HomeSceneProps) {
  const root = useRef<HTMLDivElement>(null);
  const holder = useRef<HTMLDivElement>(null);
  const pick = useRef<HTMLElement>(null);
  const stage = useRef<Stage | null>(null);
  const [section, setSection] = useState<SectionName>("top");
  const [solution, setSolution] = useState(0);
  const [event, setEvent] = useState(0);
  const [paused, setPaused] = useState(false);
  const [flat, setFlat] = useState(false);

  // A plain text key: the picture only restarts when the shapes really change.
  const eventDays = events.map((e) => e.day).join(",");
  useEffect(() => {
    let cancelled = false;
    import("./stage")
      .then(({ createStage }) => {
        if (cancelled || !root.current || !holder.current) return;
        stage.current = createStage({
          root: root.current,
          holder: holder.current,
          eventShapes: eventDays ? eventDays.split(",").map((day) => `date:${day}`) : ["date:SOON"],
          pictures: SCENE_SOLUTIONS.map((s) => s.picture),
          onSection: setSection,
          onSolution: setSolution,
          onEvent: setEvent,
        });
        if (!stage.current) setFlat(true);
      })
      .catch(() => setFlat(true));
    return () => {
      cancelled = true;
      stage.current?.dispose();
      stage.current = null;
    };
  }, [eventDays]);
  useEffect(() => stage.current?.setPaused(paused), [paused]);

  const showSolution = (i: number) => {
    const el = pick.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + (0.1 + (0.9 * (i + 0.5)) / SCENE_SOLUTIONS.length) * (el.offsetHeight - window.innerHeight) });
  };

  const chosen = SCENE_SOLUTIONS[solution];
  const chosenEvent = events[event];
  const chapters: Array<[SectionName, string, string]> = [
    ["top", "scene-top", "Start"],
    ["orbit", "scene-search", "Search"],
    ["market", "scene-marketplace", "Marketplace"],
    ["pick", "scene-solutions", "Solutions"],
    ["events", "scene-events", "Events"],
    ...(points ? [["points", "scene-points", "InfoPoints"] as [SectionName, string, string]] : []),
    ["news", "scene-news", "News"],
    ["join", "scene-join", "Join"],
  ];

  return (
    <div ref={root} id="home-scene" className={cn(styles.scene, anton.variable, flat && styles.flat)}>
      <div ref={holder} className={styles.holder} aria-hidden />

      <section id="scene-top" data-section="top" className={styles.top}>
        <div className={styles.sticky}>
          <h1 data-fade className={styles.fade}>{hero.title}</h1>
          <div data-fade className={styles.fade}>
            <p className={styles.lead}>{hero.text}</p>
            <div className={styles.buttons}>
              <Link className={styles.button} href={join.href}>Join as a member</Link>
              <Link className={cn(styles.button, styles.light)} href="/marketplace/list-your-company">List your company</Link>
            </div>
          </div>
        </div>
      </section>

      <section id="scene-search" data-section="orbit" className={styles.orbit}>
        <div className={styles.sticky}>
          <h2 data-fade className={styles.fade}>What do you need to solve?</h2>
          <ul className={styles.labels}>
            {categories.map((c) => (
              <li key={c.slug}>
                <Link data-orbit-label className={styles.label} href={searchHref(c.slug)}>{c.name}</Link>
              </li>
            ))}
          </ul>
          <form data-fade className={cn(styles.fade, styles.search)} action="/marketplace/search" method="get" role="search">
            <label htmlFor="scene-q" className="sr-only">Search the marketplace</label>
            <input id="scene-q" name="q" type="search" placeholder="Search technologies" maxLength={100} />
            <button className={styles.button} type="submit">Search</button>
          </form>
        </div>
      </section>

      <section id="scene-marketplace" data-section="market" className={styles.market}>
        <div className={styles.sticky}>
          <div data-fade className={cn(styles.fade, styles.caption)}>
            <h2>A whole wall of solutions.</h2>
            <p>Security, cloud, data and AI, all in one marketplace.</p>
          </div>
          <div data-fade className={cn(styles.fade, styles.caption)}>
            <h2>See what each company offers.</h2>
            <p>Read about them before you talk to anyone.</p>
          </div>
          <div data-fade className={cn(styles.fade, styles.caption)}>
            <h2>Pick the one that fits.</h2>
            <p>Then send your inquiry directly from their page.</p>
          </div>
        </div>
      </section>

      <section ref={pick} id="scene-solutions" data-section="pick" className={styles.pick}>
        <div className={styles.sticky}>
          <div data-fade className={styles.shade} />
          <ul data-fade className={cn(styles.fade, styles.solutions)} aria-label="Choose a solution">
            {SCENE_SOLUTIONS.map((s, i) => (
              <li key={s.slug}>
                {flat ? (
                  <Link href={searchHref(s.slug)}>{s.name}</Link>
                ) : (
                  <button type="button" aria-label={s.name} aria-current={i === solution} onClick={() => showSolution(i)}>{s.name}</button>
                )}
              </li>
            ))}
          </ul>
          <div data-fade className={cn(styles.fade, styles.chosen)}>
            <div key={chosen.slug} className={styles.arrive}>
              <h2><span>{chosen.name}</span></h2>
              <p>{chosen.text}</p>
            </div>
            <div className={styles.buttons}>
              <Link className={styles.button} href={searchHref(chosen.slug)}>See companies</Link>
              <Link className={cn(styles.button, styles.light)} href="/marketplace">All categories</Link>
            </div>
          </div>
        </div>
      </section>

      <section id="scene-events" data-section="events" className={styles.events} style={{ "--chapters": Math.max(1.4, events.length) } as React.CSSProperties}>
        <div className={styles.sticky}>
          <div data-fade className={cn(styles.fade, styles.eventsHead)}>
            <h2>Upcoming events</h2>
            <div>
              <p className={styles.lead}>{chosenEvent ? chosenEvent.summary : "New events will be announced soon. Join the newsletter to hear first."}</p>
              <div className={styles.buttons}>
                {chosenEvent && <Link className={styles.button} href={chosenEvent.href}>See this event</Link>}
                <Link className={cn(styles.button, styles.light)} href="/events">All events</Link>
              </div>
            </div>
          </div>
          {events.length > 0 && (
            <ul data-fade className={cn(styles.fade, styles.cards)}>
              {events.map((e, i) => (
                <li key={e.id} data-current={i === event}>
                  <Link href={e.href} className={styles.card}>
                    <small>{e.date}{e.isSample && <SampleBadge className="ml-2" />}</small>
                    <strong>{e.title}</strong>
                    <span>{e.place}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {points && (
        <section id="scene-points" data-section="points" className={styles.points}>
          <div className={styles.sticky}>
            <div>
              {points.wordmark}
              <h2>Get rewarded for taking part</h2>
              <p className={styles.lead}>{points.text}</p>
              <div className={styles.buttons}>
                <Link className={styles.button} href="/account/register">Start earning</Link>
                <Link className={cn(styles.button, styles.light)} href="/rewards">How it works</Link>
              </div>
            </div>
            {points.card}
          </div>
        </section>
      )}

      <section id="scene-news" data-section="news" className={styles.news}>
        <div className={styles.newsHead}>
          <h2>News &amp; insights</h2>
          <Link className={cn(styles.button, styles.light)} href="/news">All insights</Link>
        </div>
        {articles.length ? (
          <ul className={styles.cards}>
            {articles.map((a) => (
              <li key={a.id}>
                <Link href={a.href} className={styles.card}>
                  <small>{a.meta}{a.isSample && <SampleBadge className="ml-2" />}</small>
                  <strong>{a.title}</strong>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className={styles.lead}>Our first articles are being prepared.</p>
        )}
      </section>

      <section id="scene-join" data-section="join" className={styles.join}>
        <p className={styles.eyebrow}>{join.eyebrow}</p>
        <h2>{join.title}</h2>
        <p className={styles.lead}>{join.text}</p>
        <div className={styles.buttons}>
          <Link className={styles.button} href={join.href}>Join as a member</Link>
          <Link className={cn(styles.button, styles.light)} href="/marketplace/list-your-company">List your company</Link>
        </div>
      </section>

      <div className={styles.controls}>
        <nav aria-label="Parts of this page" className={styles.dots}>
          {chapters.map(([name, id, label]) => (
            <a key={id} href={`#${id}`} aria-label={label} aria-current={section === name ? "true" : undefined} />
          ))}
        </nav>
        {!flat && (
          <button type="button" className={styles.pause} aria-label={paused ? "Resume movement" : "Pause movement"} onClick={() => setPaused((v) => !v)}>
            {paused ? <Play aria-hidden /> : <Pause aria-hidden />}
          </button>
        )}
      </div>
    </div>
  );
}
