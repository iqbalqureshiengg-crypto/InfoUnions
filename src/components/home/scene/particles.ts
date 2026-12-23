import * as THREE from "three";
import { SYMBOL_U_PATH } from "@/components/brand/symbol";
import { REWARDS } from "@/lib/rewards/config";
import { clamp, createRandom } from "./math";

/**
 * Points of light that form the brand symbol, a globe, a number, the member card or a wave, and
 * flow from one shape to the next. The movement runs on the graphics chip.
 */
type Shape = { positions: Float32Array; colours: Float32Array };
/** Where a shape stands: moved by x and y, then sized. */
type Place = { x: number; y: number; scale: number };
type Dot = [position: [number, number, number], colour: number[]];

const RED = [1, 0.085, 0.03];
const WHITE = [1, 0.86, 0.78];
const HOT = [1, 0.3, 0.16];
const blend = (a: number[], b: number[], k: number) => a.map((x, i) => x + (b[i] - x) * k);
const times = (a: number[], k: number) => a.map((x) => x * k);

export type Particles = ReturnType<typeof createParticles>;

export function createParticles({ small, headingFont, displayFont }: { small: boolean; headingFont: string; displayFont: string }) {
  const count = small ? 13000 : 44000;
  const random = createRandom();
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 60);

  const make = (dot: (i: number) => Dot): Shape => {
    const positions = new Float32Array(count * 3);
    const colours = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const [p, c] = dot(i);
      positions.set(p, i * 3);
      colours.set(c, i * 3);
    }
    return { positions, colours };
  };

  /** The official iU symbol (80 x 100 artboard), given some depth. */
  const symbol = () => {
    const context = document.createElement("canvas").getContext("2d")!;
    const area = new Path2D(SYMBOL_U_PATH);
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", SYMBOL_U_PATH);
    // Measuring along a path is slow in Safari, so measure it a few times and fill in between.
    const length = path.getTotalLength();
    const outline = Array.from({ length: 241 }, (_, i) => path.getPointAtLength((length * i) / 240));
    const scale = 0.036;
    const depth = 0.42;
    return make((i) => {
      const isDot = i % 100 < 17;
      const onEdge = random() < 0.5;
      let x: number;
      let y: number;
      if (isDot && onEdge) {
        const t = random() * 80;
        const u = t % 20;
        [x, y] = [[u, 0], [20, u], [20 - u, 20], [0, 20 - u]][Math.floor(t / 20)];
        const cx = clamp(x, 4, 16);
        const cy = clamp(y, 4, 16);
        const l = Math.hypot(x - cx, y - cy);
        if (l > 4) [x, y] = [cx + ((x - cx) / l) * 4, cy + ((y - cy) / l) * 4];
      } else if (isDot) {
        [x, y] = [random() * 20, random() * 20];
      } else if (onEdge) {
        const t = random() * 239.999;
        const j = Math.floor(t);
        x = outline[j].x + (outline[j + 1].x - outline[j].x) * (t - j);
        y = outline[j].y + (outline[j + 1].y - outline[j].y) * (t - j);
      } else {
        do [x, y] = [random() * 80, random() * 100];
        while (!context.isPointInPath(area, x, y));
      }
      const z = onEdge ? (random() < 0.8 ? (random() < 0.6 ? 1 : -1) * depth : (random() * 2 - 1) * depth) : random() < 0.6 ? depth : -depth;
      const jitter = onEdge ? 0.012 : 0.02;
      const j = () => (random() - 0.5) * jitter;
      const colour = isDot ? blend(RED, HOT, random() * 0.5) : blend(WHITE, HOT, random() * 0.35);
      return [[(x - 40) * scale + j(), (50 - y) * scale + j(), z + j()], times(colour, (onEdge ? 1 : 0.4) * (z > 0 ? 1 : 0.5))];
    });
  };

  const globe = () => {
    const place = () => {
      const z = random() * 1.7 - 0.85;
      const a = random() * 6.283;
      const r = Math.sqrt(1 - z * z);
      return new THREE.Vector3(r * Math.cos(a), z, r * Math.sin(a));
    };
    const routes = Array.from({ length: 34 }, () => [place(), place()]);
    return make((i) => {
      const u = i % 10;
      if (u < 4) {
        const z = 1 - (2 * i) / count;
        const a = i * 2.39996;
        const r = Math.sqrt(1 - z * z);
        return [[r * Math.cos(a) * 1.85, z * 1.85, r * Math.sin(a) * 1.85], times(blend(RED, HOT, random()), 0.55)];
      }
      if (u < 6) {
        const latitude = (Math.floor(random() * 11) - 5) * 0.26;
        const a = random() * 6.283;
        return [[Math.cos(latitude) * Math.cos(a) * 1.86, Math.sin(latitude) * 1.86, Math.cos(latitude) * Math.sin(a) * 1.86], times(RED, 0.8)];
      }
      const [from, to] = routes[Math.floor(random() * routes.length)];
      const t = random();
      const v = from.clone().lerp(to, t).normalize().multiplyScalar(1.87 + Math.sin(t * Math.PI) * 0.42);
      return [[v.x, v.y, v.z], blend(HOT, WHITE, 1 - Math.abs(t * 2 - 1) * 0.8)];
    });
  };

  const wave = () =>
    make(() => {
      const x = (random() - 0.5) * 17;
      const z = (random() - 0.62) * 13;
      const y = -1.5 + Math.sin(x * 0.75 + z * 0.35) * 0.42 + Math.sin(z * 0.9 - x * 0.3) * 0.36;
      return [[x, y, z], times(blend(RED, WHITE, clamp((y + 1.9) * 0.7)), 0.75)];
    });

  /** A number or short word, `height` units tall and never wider than `maxWidth`. */
  const text = (value: string, height: number, maxWidth: number) => {
    const canvas = document.createElement("canvas");
    canvas.width = 1200;
    canvas.height = 460;
    const context = canvas.getContext("2d", { willReadFrequently: true })!;
    context.font = `400 400px ${headingFont}, Impact, sans-serif`;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(value, 600, 240, 1160);
    const { data } = context.getImageData(0, 0, 1200, 460);
    const filled = (x: number, y: number) => data[(y * 1200 + x) * 4 + 3] > 128;
    const inside: number[] = [];
    const edge: number[] = [];
    let [top, bottom, left, right] = [460, 0, 1200, 0];
    for (let y = 2; y < 458; y += 2)
      for (let x = 4; x < 1196; x += 2) {
        if (!filled(x, y)) continue;
        [top, bottom, left, right] = [Math.min(top, y), Math.max(bottom, y), Math.min(left, x), Math.max(right, x)];
        inside.push(x, y);
        if (!filled(x - 3, y) || !filled(x + 3, y) || !filled(x, y - 3) || !filled(x, y + 3)) edge.push(x, y);
      }
    if (!inside.length) return globe();
    const scale = Math.min(height / (bottom - top), maxWidth / (right - left));
    const middle = (top + bottom) / 2;
    return make(() => {
      const onEdge = random() < 0.5 && edge.length > 0;
      const list = onEdge ? edge : inside;
      const j = Math.floor((random() * list.length) / 2) * 2;
      const z = (random() < 0.62 ? 1 : -1) * 0.3 + (onEdge && random() < 0.25 ? (random() - 0.5) * 0.6 : 0);
      const colour = onEdge ? blend(WHITE, HOT, random() * 0.5) : blend(RED, HOT, random() * 0.6);
      return [[(list[j] - 600 + random() * 2) * scale, (middle - list[j + 1] + random() * 2) * scale, z], times(colour, (onEdge ? 1 : 0.6) * (z > 0 ? 1 : 0.5))];
    });
  };

  /** The member card from the page, one unit wide, so the dots can land exactly on the real card. */
  const card = () => {
    const [width, height] = [960, 605];
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d", { willReadFrequently: true })!;
    /** The places covered by one part of the drawing. */
    const part = (draw: () => void) => {
      context.clearRect(0, 0, width, height);
      context.save();
      draw();
      context.restore();
      const { data } = context.getImageData(0, 0, width, height);
      const list: number[] = [];
      for (let y = 0; y < height; y += 2) for (let x = 0; x < width; x += 2) if (data[(y * width + x) * 4 + 3] > 128) list.push(x, y);
      return list;
    };
    const coin = [768, 413] as const;
    const symbolAt = () => context.setTransform(1.02, 0, 0, 1.02, coin[0] - 41, coin[1] - 55);
    const parts: Array<{ share: number; list: number[]; colour: () => number[] }> = [
      {
        share: 0.26,
        list: part(() => {
          context.lineWidth = 5;
          context.beginPath();
          context.moveTo(480, 3);
          context.arcTo(957, 3, 957, 302, 46);
          context.arcTo(957, 602, 480, 602, 46);
          context.arcTo(3, 602, 3, 302, 46);
          context.arcTo(3, 3, 480, 3, 46);
          context.closePath();
          context.stroke();
        }),
        colour: () => blend(WHITE, HOT, random() * 0.7),
      },
      {
        share: 0.2,
        list: part(() => {
          context.lineWidth = 27;
          context.beginPath();
          context.arc(...coin, 113, 0, 7);
          context.stroke();
        }),
        colour: () => times(blend(RED, HOT, random() * 0.6), 0.8),
      },
      { share: 0.13, list: part(() => (symbolAt(), context.fill(new Path2D(SYMBOL_U_PATH)))), colour: () => times(WHITE, 0.7) },
      { share: 0.03, list: part(() => (symbolAt(), context.fillRect(0, 0, 20, 20))), colour: () => RED },
      {
        share: 0.15,
        list: part(() => {
          const [first, second] = REWARDS.wordmark;
          context.font = `400 60px ${displayFont}, sans-serif`;
          context.fillText(first, 64, 118);
          const start = 64 + context.measureText(first).width;
          context.font = `700 60px ${displayFont}, sans-serif`;
          context.fillText(second, start, 118);
        }),
        colour: () => times(WHITE, 0.75),
      },
      { share: 0.13, list: part(() => context.fillRect(6, 6, 948, 593)), colour: () => times(blend(RED, HOT, random()), 0.4) },
    ].filter((p) => p.list.length);
    const [cos, sin] = [Math.cos(Math.PI / 60), Math.sin(Math.PI / 60)]; // The card leans by 3 degrees.
    return make((i) => {
      let left = ((i * 7919) % count) / count;
      const found = parts.find((p) => (left -= p.share) < 0);
      let [x, y, z] = [0, 0, 0];
      let colour: number[];
      if (found) {
        const j = Math.floor((random() * found.list.length) / 2) * 2;
        x = (found.list[j] + random() * 2) / width - 0.5;
        y = (height / 2 - found.list[j + 1] - random() * 2) / width;
        z = (random() - 0.5) * 0.02;
        colour = found.colour();
      } else {
        // The rest keeps glittering around the card.
        const a = random() * 6.283;
        const r = 1 + random() * random() * 0.5;
        [x, y, z] = [Math.cos(a) * 0.6 * r, Math.sin(a) * 0.42 * r, (random() - 0.5) * 0.3];
        colour = times(blend(HOT, WHITE, random()), 0.8);
      }
      return [[x * cos - y * sin, x * sin + y * cos, z], colour];
    });
  };

  const cache = new Map<string, Shape>();
  /** "symbol", "globe", "wave", "card" or "date:22". */
  const shape = (key: string): Shape => {
    let found = cache.get(key);
    if (!found) {
      const [kind, value = ""] = key.split(/:(.*)/);
      found =
        kind === "symbol" ? symbol()
        : kind === "globe" ? globe()
        : kind === "wave" ? wave()
        : kind === "card" ? card()
        : text(value, small ? 1.9 : 2.7, small ? 3.6 : 6);
      cache.set(key, found);
    }
    return found;
  };

  const attribute = () => new THREE.BufferAttribute(new Float32Array(count * 3), 3);
  const from = attribute();
  const to = attribute();
  const colourFrom = attribute();
  const colourTo = attribute();
  const seeds = Float32Array.from({ length: count }, random);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", from);
  geometry.setAttribute("positionTo", to);
  geometry.setAttribute("colourFrom", colourFrom);
  geometry.setAttribute("colourTo", colourTo);
  geometry.setAttribute("seed", new THREE.BufferAttribute(seeds, 1));

  const uniforms = {
    progress: { value: 1 },
    time: { value: 0 },
    burst: { value: 0 },
    visible: { value: 1 },
    pointer: { value: new THREE.Vector2(9, 9) },
    aspect: { value: 1 },
    dotSize: { value: 1 },
    swell: { value: 0 },
    reflection: { value: 1 },
    placeFrom: { value: new THREE.Vector3(0, 0, 1) },
    placeTo: { value: new THREE.Vector3(0, 0, 1) },
  };
  const material = (mirrored: boolean) =>
    new THREE.ShaderMaterial({
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms,
      vertexShader: /* glsl */ `
        attribute vec3 positionTo, colourFrom, colourTo;
        attribute float seed;
        uniform float progress, time, burst, aspect, dotSize, swell, reflection;
        uniform vec2 pointer;
        uniform vec3 placeFrom, placeTo;
        varying vec3 vColour;
        varying float vAlpha;
        void main() {
          float k = clamp(progress * 1.7 - seed * .7, 0., 1.);
          k = k * k * (3. - 2. * k);
          vec3 p = mix(position * placeFrom.z + vec3(placeFrom.xy, 0.), positionTo * placeTo.z + vec3(placeTo.xy, 0.), k);
          // Swirl outwards while changing shape, and always drift a little.
          float s = sin(k * 3.14159);
          float h = seed * 97.;
          p += s * vec3(sin(h + p.y * 2.), cos(h * 1.7 + p.x * 2.), sin(h * 2.3 + p.z)) * (.35 + .9 * fract(h * 3.1));
          p += .014 * vec3(sin(time * 1.3 + h), cos(time * 1.1 + h * 2.), sin(time * .9 + h * 3.));
          p.y += swell * .22 * sin(time * .8 + p.x * .9 + p.z * .6);
          p += burst * burst * normalize(p + vec3(.001)) * (3. + 9. * fract(h * 7.7));
          vec4 w = modelMatrix * vec4(p, 1.);
          ${mirrored ? "w.y = -4.5 - w.y; w.x += .05 * sin(w.y * 14. + time * 2.) * (1. + fract(h));" : ""}
          vec4 q = projectionMatrix * viewMatrix * w;
          // Dots move away from the mouse.
          vec2 n = q.xy / q.w;
          vec2 e = (n - pointer) * vec2(aspect, 1.);
          float near = 1. - smoothstep(0., .17, length(e));
          n += normalize(e + 1e-4) * vec2(1. / aspect, 1.) * near * .12;
          q.xy = n * q.w;
          gl_Position = q;
          gl_PointSize = clamp(dotSize * (${small ? "1.1" : ".8"} + 1.9 * pow(fract(h * 5.3), 5.)) / q.w, 1., 14.);
          vColour = mix(colourFrom, colourTo, k) * (1. + near * 1.3 + s * .5);
          vAlpha = ${mirrored ? ".2 * reflection * smoothstep(-5.2, -2.3, w.y)" : "1."} * (.72 + .28 * sin(time * 2. + h * 6.));
        }`,
      fragmentShader: /* glsl */ `
        uniform float visible;
        varying vec3 vColour;
        varying float vAlpha;
        void main() {
          float a = smoothstep(.5, .05, length(gl_PointCoord - .5));
          gl_FragColor = vec4(pow(vColour, vec3(.75)) * a * vAlpha * visible, 1.);
        }`,
    });

  const group = new THREE.Group();
  for (const mirrored of [false, true]) {
    const points = new THREE.Points(geometry, material(mirrored));
    points.frustumCulled = false;
    group.add(points);
  }
  scene.add(group);

  const glow = (vertexShader: string, fragmentShader: string) =>
    new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, uniforms, vertexShader, fragmentShader });
  const backdrop = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    glow(
      "varying vec2 u; void main() { u = position.xy; gl_Position = vec4(position.xy, 0., 1.); }",
      /* glsl */ `
        uniform float visible;
        varying vec2 u;
        void main() {
          float d = length(u * vec2(.8, 1.) - vec2(0., .12));
          gl_FragColor = vec4(vec3(.14, .014, .006) * pow(max(0., 1. - d * .8), 1.7) * visible, 1.);
        }`,
    ),
  );
  backdrop.frustumCulled = false;
  backdrop.renderOrder = -1;
  const ripples = new THREE.Mesh(
    new THREE.PlaneGeometry(26, 26),
    glow(
      "varying vec2 u; void main() { u = (uv - .5) * 26.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
      /* glsl */ `
        uniform float time, visible;
        varying vec2 u;
        void main() {
          float d = length(u);
          float w = abs(fract(d * .42 - time * .09) - .5);
          float line = smoothstep(.035, 0., w) + .35 * smoothstep(.16, 0., w);
          float fade = smoothstep(9.5, 1., d) * smoothstep(.2, 1.2, d);
          gl_FragColor = vec4((vec3(.85, .09, .03) * line * fade * .55 + vec3(.125, .01, 0.) * smoothstep(5., 0., d)) * visible, 1.);
        }`,
    ),
  );
  ripples.rotation.x = -Math.PI / 2;
  ripples.position.y = -2.25;
  scene.add(backdrop, ripples);

  let current = "";
  let progress = 1;
  /** Start flowing towards another shape. */
  const morphTo = (key: string, instantly: boolean) => {
    if (key === current) return;
    const next = shape(key);
    const [placeFrom, placeTo] = [uniforms.placeFrom.value, uniforms.placeTo.value];
    if (!current || progress >= 1) {
      const start = current ? shape(current) : next;
      from.set(start.positions);
      colourFrom.set(start.colours);
      placeFrom.copy(placeTo);
    } else {
      // Interrupted half-way: carry on from wherever each dot is now.
      for (let i = 0; i < count; i++) {
        let e = clamp(progress * 1.7 - seeds[i] * 0.7);
        e = e * e * (3 - 2 * e);
        for (let axis = 0; axis < 3; axis++) {
          const j = i * 3 + axis;
          const [moveFrom, moveTo] = axis < 2 ? [placeFrom.getComponent(axis), placeTo.getComponent(axis)] : [0, 0];
          const start = from.array[j] * placeFrom.z + moveFrom;
          (from.array as Float32Array)[j] = start + (to.array[j] * placeTo.z + moveTo - start) * e;
          (colourFrom.array as Float32Array)[j] += (colourTo.array[j] - colourFrom.array[j]) * e;
        }
      }
      placeFrom.set(0, 0, 1);
    }
    placeTo.set(0, 0, 1);
    to.set(next.positions);
    colourTo.set(next.colours);
    for (const a of [from, to, colourFrom, colourTo]) a.needsUpdate = true;
    progress = current && !instantly ? 0 : 1;
    current = key;
  };
  /** Move on by `ms`, but no further than `target`, so scrolling can also hold a shape half-way or undo it. */
  const advance = (ms: number, target = 1) => {
    const step = ms / 1700;
    progress += clamp(target - progress, -step, step);
    uniforms.progress.value = progress;
    return progress;
  };
  /** Put the current shape somewhere else in the picture. */
  const place = ({ x, y, scale }: Place) => void uniforms.placeTo.value.set(x, y, scale);

  return { scene, camera, group, uniforms, morphTo, advance, place, prepare: (key: string) => void shape(key) };
}
