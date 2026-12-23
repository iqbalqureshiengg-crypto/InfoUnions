import * as THREE from "three";
import { SYMBOL_U_PATH } from "@/components/brand/symbol";
import { clamp, createRandom } from "./math";

/**
 * Points of light that form the brand symbol, a globe, a number or a wave, and
 * flow from one shape to the next. The movement runs on the graphics chip.
 */
type Shape = { positions: Float32Array; colours: Float32Array };
type Dot = [position: [number, number, number], colour: number[]];

const RED = [1, 0.085, 0.03];
const WHITE = [1, 0.86, 0.78];
const HOT = [1, 0.3, 0.16];
const blend = (a: number[], b: number[], k: number) => a.map((x, i) => x + (b[i] - x) * k);
const times = (a: number[], k: number) => a.map((x) => x * k);

export type Particles = ReturnType<typeof createParticles>;

export function createParticles({ small, headingFont }: { small: boolean; headingFont: string }) {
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

  const cache = new Map<string, Shape>();
  /** "symbol", "globe", "wave", "date:22" or "points:2,000". */
  const shape = (key: string): Shape => {
    let found = cache.get(key);
    if (!found) {
      const [kind, value = ""] = key.split(/:(.*)/);
      found =
        kind === "symbol" ? symbol()
        : kind === "globe" ? globe()
        : kind === "wave" ? wave()
        : kind === "points" ? text(value, small ? 1.05 : 2.2, small ? 3.4 : 7)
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
        uniform float progress, time, burst, aspect, dotSize, swell;
        uniform vec2 pointer;
        varying vec3 vColour;
        varying float vAlpha;
        void main() {
          float k = clamp(progress * 1.7 - seed * .7, 0., 1.);
          k = k * k * (3. - 2. * k);
          vec3 p = mix(position, positionTo, k);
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
          vAlpha = ${mirrored ? ".2 * smoothstep(-5.2, -2.3, w.y)" : "1."} * (.72 + .28 * sin(time * 2. + h * 6.));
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
    if (!current || progress >= 1) {
      const start = current ? shape(current) : next;
      from.set(start.positions);
      colourFrom.set(start.colours);
    } else {
      // Interrupted half-way: carry on from wherever each dot is now.
      const lists = [[from, to], [colourFrom, colourTo]] as const;
      for (let i = 0; i < count; i++) {
        let e = clamp(progress * 1.7 - seeds[i] * 0.7);
        e = e * e * (3 - 2 * e);
        for (const [a, b] of lists)
          for (let j = i * 3; j < i * 3 + 3; j++) (a.array as Float32Array)[j] += (b.array[j] - a.array[j]) * e;
      }
    }
    to.set(next.positions);
    colourTo.set(next.colours);
    for (const a of [from, to, colourFrom, colourTo]) a.needsUpdate = true;
    progress = current && !instantly ? 0 : 1;
    current = key;
  };
  const advance = (ms: number) => {
    progress = Math.min(1, progress + ms / 1700);
    uniforms.progress.value = progress;
  };

  return { scene, camera, group, uniforms, morphTo, advance, prepare: (key: string) => void shape(key) };
}
