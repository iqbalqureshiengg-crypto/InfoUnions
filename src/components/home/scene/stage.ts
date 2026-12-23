import * as THREE from "three";
import { clamp, smooth } from "./math";
import { createParticles } from "./particles";
import { createWall } from "./wall";

/**
 * Connects the moving picture to the page. Every section of the homepage is
 * ordinary HTML; this only reads how far the visitor has scrolled, fades the
 * text in and out, and draws the matching picture behind it.
 */
export type SectionName = "top" | "orbit" | "market" | "pick" | "events" | "points" | "news" | "join";

export type StageOptions = {
  root: HTMLElement;
  holder: HTMLElement;
  /** Shapes for the events part, one per event ("date:22"), or one word when there are none. */
  eventShapes: string[];
  pictures: string[];
  onSection: (name: SectionName) => void;
  onSolution: (index: number) => void;
  onEvent: (index: number) => void;
};

export type Stage = { dispose: () => void; setPaused: (paused: boolean) => void };

type Section = { el: HTMLElement; top: number; height: number; fades: HTMLElement[] };
const SMALL = 820;

/** Returns null when the browser can't draw 3D; the page then shows a still picture. */
export function createStage(options: StageOptions): Stage | null {
  const { root, holder } = options;
  const canvas = document.createElement("canvas");
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  } catch {
    return null;
  }
  canvas.setAttribute("aria-hidden", "true");
  holder.append(canvas);

  let small = window.innerWidth <= SMALL;
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.autoClear = false;
  renderer.setClearColor(0x0a0505, 1);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = small ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const headingFont = getComputedStyle(root).getPropertyValue("--font-anton").trim() || "Impact";
  const manager = new THREE.LoadingManager();
  const displayFont = getComputedStyle(root).getPropertyValue("--font-montserrat").trim() || "sans-serif";
  const particles = createParticles({ small, headingFont, displayFont });
  const wall = createWall({ renderer, manager, small, pictures: options.pictures });

  /* Where everything is on the page. Measured only when the layout changes. */
  const sections = new Map<SectionName, Section>();
  for (const el of root.querySelectorAll<HTMLElement>("[data-section]"))
    sections.set(el.dataset.section as SectionName, { el, top: 0, height: 1, fades: [...el.querySelectorAll<HTMLElement>("[data-fade]")] });
  const at = (name: SectionName) => sections.get(name)!;
  const [top, orbit, market, pick, events, news, join] = (["top", "orbit", "market", "pick", "events", "news", "join"] as const).map(at);
  const pointsSection = sections.get("points");
  const sticky = top.el.firstElementChild as HTMLElement;
  const memberCard = pointsSection?.el.querySelector<HTMLElement>("[data-member-card]") ?? null;
  /** The member card inside its screen: middle and width in pixels, and how long the screen stays put. */
  const card = { x: 0, y: 0, width: 1, hold: 0 };
  const labels = [...root.querySelectorAll<HTMLElement>("[data-orbit-label]")].map((el) => ({ el, width: 0 }));
  let vh = window.innerHeight;
  let end = 0;
  const measure = () => {
    vh = sticky.clientHeight || window.innerHeight;
    const scroll = window.scrollY;
    for (const s of sections.values()) {
      const box = s.el.getBoundingClientRect();
      s.top = box.top + scroll;
      s.height = box.height;
    }
    end = join.top + join.height;
    for (const l of labels) l.width = l.el.offsetWidth;
    if (pointsSection && memberCard) {
      const screen = (pointsSection.el.firstElementChild as HTMLElement).getBoundingClientRect();
      const box = memberCard.getBoundingClientRect();
      card.x = (box.left + box.right) / 2 - screen.left;
      card.y = (box.top + box.bottom) / 2 - screen.top;
      card.width = memberCard.offsetWidth;
      card.hold = Math.max(0, pointsSection.height - screen.height);
    }
  };
  const progress = (s: Section) => clamp((window.scrollY - s.top) / (s.height - vh));

  /* Fading text */
  const shown = new WeakMap<HTMLElement, number>();
  const fade = (el: HTMLElement, amount: number) => {
    const value = Number(amount.toFixed(3));
    if (shown.get(el) === value) return;
    shown.set(el, value);
    el.style.setProperty("--o", String(value));
    el.toggleAttribute("data-off", value < 0.02);
  };
  let section: SectionName | null = null;
  let solution = -1;
  let event = -1;
  const updateText = () => {
    const y = window.scrollY;
    const calm = reducedMotion.matches;
    const [p0, p1, p2, p3] = [top, orbit, market, pick].map(progress);
    for (const el of top.fades) fade(el, 1 - smooth(0.25, 0.8, p0));
    for (const el of orbit.fades) fade(el, smooth(-0.5, 0, (y - orbit.top) / vh) * (1 - smooth(0.78, 0.95, p1)));
    const [first, second, third] = market.fades;
    fade(first, calm ? 1 - smooth(0.2, 0.4, p2) : smooth(0.05, 0.12, p2) * (1 - smooth(0.3, 0.37, p2)));
    fade(second, calm ? 0 : smooth(0.4, 0.47, p2) * (1 - smooth(0.6, 0.67, p2)));
    fade(third, calm ? smooth(0.5, 0.7, p2) : smooth(0.7, 0.77, p2) * (1 - smooth(0.93, 0.99, p2)));
    const picking = smooth(0.03, 0.1, p3) * (1 - smooth(events.top - vh * 0.75, events.top - vh * 0.35, y));
    for (const el of pick.fades) fade(el, picking);
    for (const el of events.fades) fade(el, smooth(-0.45, -0.05, (y - events.top) / vh));

    const count = options.pictures.length;
    const nextSolution = clamp(Math.floor(((p3 - 0.1) / 0.9) * count), 0, count - 1);
    if (nextSolution !== solution) {
      if (solution >= 0) wall.showSolution(nextSolution, calm);
      solution = nextSolution;
      options.onSolution(solution);
    }
    const nextEvent = Math.min(options.eventShapes.length - 1, Math.floor(progress(events) * options.eventShapes.length));
    if (nextEvent !== event) options.onEvent((event = nextEvent));
    let current: SectionName = "top";
    for (const [name, s] of sections) if (y >= s.top - vh * 0.5) current = name;
    if (current !== section) options.onSection((section = current));
  };

  /* The member card: dots gather as the visitor scrolls, and the real card appears where they land. */
  let formed = 0;
  let shownForm = -1;
  const gathering = () => clamp(((window.scrollY - pointsSection!.top) / vh + 0.4) / (card.hold > vh * 0.4 ? 0.85 : 0.45));
  const showCard = (shape: string, progress: number, dt: number) => {
    if (!pointsSection) return;
    const target = gathering();
    const past = window.scrollY > pointsSection.top + card.hold;
    let goal = shape === "card" ? smooth(0.72, 1, Math.min(progress, target)) : past ? 1 : 0;
    // Once complete it stays, also when the visitor scrolls back up to it.
    if (target === 1) goal = Math.max(goal, formed);
    if (reducedMotion.matches) goal = 1;
    formed += (goal - formed) * (reducedMotion.matches || (past && shape !== "card") ? 1 : 1 - Math.exp(-dt / 110));
    if (Math.abs(goal - formed) < 0.004) formed = goal;
    const value = Number(formed.toFixed(3));
    if (value !== shownForm) pointsSection.el.style.setProperty("--form", String((shownForm = value)));
  };
  const corner = new THREE.Vector3();
  const placeOnCard = () => {
    const { camera } = particles;
    const top = pointsSection!.top - window.scrollY;
    const y = top + clamp(-top, 0, card.hold) + card.y;
    camera.updateMatrixWorld();
    corner.set((card.x / width) * 2 - 1, 1 - (y / height) * 2, 0.5).unproject(camera).sub(camera.position);
    corner.multiplyScalar(-camera.position.z / corner.z).add(camera.position);
    const unitsPerPixel = (2 * camera.position.z * Math.tan((camera.fov * Math.PI) / 360)) / height;
    particles.place({ x: corner.x, y: corner.y, scale: card.width * unitsPerPixel });
  };

  /* Points of light */
  const lookY = { value: 0 };
  let sway = 1;
  let lightsWereHidden = true;
  const drawParticles = (visible: number, dt: number, still: boolean) => {
    const y = window.scrollY;
    const middle = y + vh * 0.5;
    let shape = "symbol";
    if (middle > orbit.top) shape = "globe";
    if (middle > events.top - vh * 0.5) shape = options.eventShapes[Math.max(0, event)];
    if (memberCard && pointsSection && middle > pointsSection.top + vh * 0.1) shape = "card";
    // A calm wave behind the articles.
    if (middle > news.top - vh * 0.1) shape = "wave";
    if (middle > join.top) shape = "symbol";
    particles.morphTo(shape, reducedMotion.matches);
    const calm = reducedMotion.matches;
    const isCard = shape === "card";
    showCard(shape, particles.advance(dt, isCard && !calm ? gathering() : 1), dt);

    const { uniforms, camera, group } = particles;
    uniforms.time.value = time;
    uniforms.visible.value = visible;
    uniforms.burst.value =
      y < market.top + vh ? smooth(market.top - vh * 0.8, market.top + vh * 0.1, y) : (1 - smooth(events.top - vh * 0.65, events.top, y)) * 0.6;
    uniforms.pointer.value.set(mouse.inside ? mouse.x : 9, mouse.inside ? mouse.y : 9);
    uniforms.swell.value += ((shape === "wave" ? 1 : 0) - uniforms.swell.value) * 0.05;

    uniforms.reflection.value += ((isCard ? 0 : 1) - uniforms.reflection.value) * 0.05;

    const isGlobe = shape === "globe";
    const isWave = shape === "wave";
    const opening = shape === "symbol" && y < market.top;
    const closing = shape === "symbol" && !opening;
    // Phones with the browser bars showing have little room above the text.
    const short = small && vh / width < 1.95;
    const narrow = !small && window.innerWidth < 1200;
    const distance = isWave ? 8.5 : isCard ? 10 : closing ? (short ? 21 : small ? 17.5 : 16) : opening ? (short ? 19.5 : small ? 15.5 : narrow ? 16 : 12.5) : isGlobe ? (small ? 13 : 9.6) : small ? 13.5 : 11;
    // The card is drawn straight on, so that it matches the one on the page.
    const level = isWave ? 1.15 : isCard ? 0.3 : 0.9;
    const side = opening && !small ? -1.5 : 0;
    const look = isCard ? level : small
      ? opening ? (short ? -3.1 : -1.6) : closing ? (short ? -3.7 : -2.5) : -0.5
      : closing ? -2.1 : opening ? (narrow ? -2.1 : -0.8) : isGlobe ? -0.08 : -0.25;
    const step = still || lightsWereHidden ? 1 : 1 - Math.exp(-dt / 300);
    lightsWereHidden = false;
    camera.position.x += (side - camera.position.x) * step;
    camera.position.y += (level - camera.position.y) * step;
    camera.position.z += (distance - camera.position.z) * step;
    lookY.value += (look - lookY.value) * step;
    camera.lookAt(camera.position.x, lookY.value, 0);
    const swayTo = isWave ? 0 : isCard ? 1 - smooth(0, 0.6, uniforms.progress.value) : 1;
    sway += (swayTo - sway) * step;
    group.rotation.y = isGlobe ? time * 0.16 + progress(orbit) * 2.2 : ((still ? 0.25 : Math.sin(time * 0.42) * 0.42) + lean.x * 0.22) * sway;
    if (isCard) placeOnCard();
    renderer.render(particles.scene, camera);
    moveLabels(isGlobe ? smooth(-0.35, 0.1, (y - orbit.top) / vh) * (1 - smooth(market.top - vh * 0.95, market.top - vh * 0.55, y)) : 0);
  };

  /** Technology names circling the globe. */
  let labelsHidden = false;
  const moveLabels = (amount: number) => {
    if (amount < 0.03) {
      if (!labelsHidden) for (const { el } of labels) el.style.visibility = "hidden";
      labelsHidden = true;
      return;
    }
    labelsHidden = false;
    const radiusX = small ? width * 0.36 : Math.min(width * 0.37, vh * 0.72);
    const radiusY = small ? vh * 0.2 : vh * 0.25;
    labels.forEach(({ el, width: w }, i) => {
      const a = (i / labels.length) * 6.283 + time * 0.1 + progress(orbit) * 2.4;
      const z = Math.sin(a);
      const x = clamp(width / 2 + Math.cos(a) * radiusX - w / 2, 8, width - w - 8);
      // A label someone has tabbed to stays fully visible.
      el.style.visibility = "visible";
      el.style.opacity = String(amount * (0.5 + 0.25 * (z + 1)));
      el.style.zIndex = z > 0 ? "2" : "0";
      el.style.transform = `translate(${x}px,${vh * (small ? 0.46 : 0.5) + z * radiusY - 22}px) scale(${0.82 + 0.1 * (z + 1)}) rotate(${small ? 0 : -5 * Math.cos(a)}deg)`;
    });
  };

  /* One frame */
  const mouse = { x: 0, y: 0, inside: false };
  const lean = { x: 0, y: 0 };
  let paused = false;
  let time = 0;
  const frame = (dt: number) => {
    const y = window.scrollY;
    if (y > end) return;
    const calm = reducedMotion.matches;
    const still = paused || calm;
    if (!still) time += dt / 1000;
    lean.x += ((still ? 0 : mouse.x) - lean.x) * 0.06;
    lean.y += ((still ? 0 : mouse.y) - lean.y) * 0.06;
    updateText();
    const wallVisible = smooth(market.top - vh * 0.45, market.top + vh * 0.12, y) * (1 - smooth(events.top - vh * 0.8, events.top - vh * 0.3, y));
    const lightsVisible =
      y < market.top + vh ? 1 - smooth(market.top - vh * 0.3, market.top + vh * 0.1, y) : smooth(events.top - vh * 0.65, events.top - vh * 0.05, y);
    renderer.clear();
    if (wallVisible > 0) {
      const flight = progress(market);
      wall.render({ flight: calm ? (flight < 0.45 ? 0.52 : 1) : flight, picking: progress(pick), visible: wallVisible, small, still, time, dt, lean });
    }
    if (lightsVisible > 0) drawParticles(lightsVisible, dt, still);
    else {
      lightsWereHidden = true;
      moveLabels(0);
    }
  };

  /* Size. Phones change the window height whenever the address bar moves; redrawing for that would stutter. */
  let pixelRatio = Math.min(window.devicePixelRatio || 1, small ? 1.5 : 1.75);
  let width = 0;
  let height = 0;
  let appliedRatio = 0;
  const resize = () => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    small = window.innerWidth <= SMALL;
    const sameHeight = h === height || (small && Math.abs(h - height) < 140);
    if (appliedRatio === pixelRatio && w === width && sameHeight) return;
    [width, height, appliedRatio] = [w, h, pixelRatio];
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(w, h, false);
    particles.camera.aspect = w / h;
    particles.camera.updateProjectionMatrix();
    particles.uniforms.aspect.value = w / h;
    particles.uniforms.dotSize.value = h * pixelRatio * 0.021;
    wall.resize(w / h);
  };

  /* Get later shapes and pictures ready one at a time while the visitor is still reading the top. */
  const jobs: Array<() => void> = ["globe", ...options.eventShapes, ...(memberCard ? ["card"] : []), "wave"].map((key) => () => particles.prepare(key));
  let prepared = false;
  const pictureJobs = () => {
    if (prepared || disposed) return;
    prepared = true;
    jobs.unshift(...wall.preparation());
  };
  manager.onLoad = pictureJobs;

  let disposed = false;
  let request = 0;
  let previous = 0;
  let lastJob = 0;
  let frames = 0;
  let elapsed = 0;
  let slowRounds = 0;
  const loop = (now: number) => {
    request = requestAnimationFrame(loop);
    const dt = Math.min(80, now - previous || 16);
    previous = now;
    frame(dt);
    if (jobs.length && now - lastJob > 50) {
      lastJob = now;
      jobs.shift()!();
    }
    // A device that stays slow gets a slightly less sharp picture.
    elapsed += dt;
    if (++frames === 45) {
      slowRounds = elapsed / frames > 22 ? slowRounds + 1 : 0;
      if (slowRounds > 1 && pixelRatio > 1) {
        slowRounds = 0;
        pixelRatio = Math.max(1, pixelRatio * 0.82);
        resize();
      }
      frames = elapsed = 0;
    }
  };

  const onPointer = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
    mouse.y = 1 - (e.clientY / window.innerHeight) * 2;
    mouse.inside = true;
  };
  window.addEventListener("pointermove", onPointer);
  const layout = new ResizeObserver(() => {
    measure();
    resize();
  });

  const start = () => {
    if (disposed || request) return;
    measure();
    resize();
    layout.observe(root);
    layout.observe(document.body);
    layout.observe(canvas);
    request = requestAnimationFrame(loop);
  };
  // The numbers are drawn in the heading font, so wait for it (but not for long).
  const timeout = window.setTimeout(start, 2500);
  document.fonts.load(`400 100px ${headingFont}`).then(start, start);

  return {
    setPaused: (value) => void (paused = value),
    dispose: () => {
      disposed = true;
      cancelAnimationFrame(request);
      clearTimeout(timeout);
      window.removeEventListener("pointermove", onPointer);
      layout.disconnect();
      for (const scene of [particles.scene, wall.scene])
        scene.traverse((o) => {
          if (!(o instanceof THREE.Mesh || o instanceof THREE.Points)) return;
          o.geometry.dispose();
          for (const m of [o.material].flat() as THREE.Material[]) m.dispose();
        });
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
