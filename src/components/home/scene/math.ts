import * as THREE from "three";

export const clamp = (x: number, min = 0, max = 1) => Math.max(min, Math.min(max, x));

/** Smooth 0 to 1 step between two scroll positions. */
export function smooth(from: number, to: number, x: number) {
  const t = clamp((x - from) / (to - from));
  return t * t * (3 - 2 * t);
}

/** Repeatable random numbers, so every visitor sees the same picture. */
export function createRandom(seed = 7) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

/** A point on a smooth curve through `points`, between points[i] and points[i + 1]. */
export function curvePoint(points: THREE.Vector3[], i: number, u: number, target: THREE.Vector3) {
  const at = (n: number) => points[clamp(n, 0, points.length - 1)];
  const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
  const f = (a: number, b: number, c: number, d: number) =>
    0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u * u * u);
  return target.set(f(a.x, b.x, c.x, d.x), f(a.y, b.y, c.y, d.y), f(a.z, b.z, c.z, d.z));
}

/** Brand colours are written as sRGB hex; lighting is calculated in linear light. */
export const linear = (hex: string) => new THREE.Color(hex).convertSRGBToLinear();
