import * as THREE from "three";
import { linear } from "./math";

/**
 * The person who picks a solution. The body data is in /public/scene/person.bin
 * (positions, normals, texture coordinates and three poses, packed as integers).
 * It is computer-generated from CC0 (public domain) MakeHuman data and does not
 * show a real person. The numbers below are byte offsets into that file.
 */
const SCALE = 2.6;
const PARTS = [
  { name: "suit", vertices: 6021, indices: 30186, index: 0, uv: 60372, positions: [84456, 138648, 192840], normals: [120584, 174776, 228968] },
  { name: "skin", vertices: 8304, indices: 45585, index: 247032, uv: 338204, positions: [371420, 446156, 520892], normals: [421244, 495980, 570716] },
  { name: "hair", vertices: 2061, indices: 10032, index: 595628, uv: 615692, positions: [623936, 642488, 661040], normals: [636304, 654856, 673408] },
  { name: "shoe", vertices: 1904, indices: 9960, index: 679592, uv: 699512, positions: [707128, 724264, 741400], normals: [718552, 735688, 752824] },
] as const;

export type Person = { group: THREE.Group; reach: (amount: number) => void; textures: THREE.Texture[] };

export function createPerson(buffer: ArrayBuffer, loadTexture: (file: string, colour?: boolean) => THREE.Texture): Person {
  const group = new THREE.Group();
  const textures: THREE.Texture[] = [];
  const texture = (file: string, colour = true) => {
    const t = loadTexture(file, colour);
    textures.push(t);
    return t;
  };
  const looks: Record<(typeof PARTS)[number]["name"], THREE.MeshStandardMaterialParameters> = {
    suit: { map: texture("suit.jpg"), normalMap: texture("suit_n.jpg", false), color: linear("#4a4442"), roughness: 0.82 },
    skin: { map: texture("skin.jpg"), color: linear("#c99a7c"), roughness: 0.6 },
    hair: { map: texture("hair.png"), color: linear("#2a2220"), roughness: 0.55, alphaTest: 0.4, side: THREE.DoubleSide },
    shoe: { map: texture("shoe.jpg"), color: linear("#3a2c26"), roughness: 0.35 },
  };

  const morphed: THREE.Mesh[] = [];
  for (const part of PARTS) {
    const position = (offset: number) =>
      new THREE.BufferAttribute(Float32Array.from(new Int16Array(buffer, offset, part.vertices * 3), (v) => (v / 32767) * SCALE), 3);
    const normal = (offset: number) =>
      new THREE.BufferAttribute(Float32Array.from(new Int8Array(buffer, offset, part.vertices * 3), (v) => v / 127), 3);
    const geometry = new THREE.BufferGeometry();
    geometry.setIndex(new THREE.BufferAttribute(new Uint16Array(buffer, part.index, part.indices), 1));
    geometry.setAttribute("uv", new THREE.BufferAttribute(new Uint16Array(buffer, part.uv, part.vertices * 2), 2, true));
    geometry.setAttribute("position", position(part.positions[0]));
    geometry.setAttribute("normal", normal(part.normals[0]));
    geometry.morphAttributes.position = [position(part.positions[1]), position(part.positions[2])];
    geometry.morphAttributes.normal = [normal(part.normals[1]), normal(part.normals[2])];
    const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ ...looks[part.name], morphTargets: true, morphNormals: true }));
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    morphed.push(mesh);
    group.add(mesh);
  }

  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(0.068, 0.016, 14, 40),
    new THREE.MeshStandardMaterial({ color: linear("#eee8e0"), roughness: 0.7 }),
  );
  collar.position.set(0, 1.527, -0.012);
  collar.rotation.x = Math.PI / 2 + 0.16;
  collar.scale.set(1, 1.06, 1.5);
  group.add(collar);
  group.scale.x = -1;
  group.traverse((o) => (o.renderOrder = 3));

  /** 0 = standing, 1 = arm raised towards the solution. */
  const reach = (k: number) => {
    for (const mesh of morphed) {
      if (!mesh.morphTargetInfluences) continue;
      mesh.morphTargetInfluences[0] = k < 0.5 ? k * 2 : 2 - k * 2;
      mesh.morphTargetInfluences[1] = k < 0.5 ? 0 : k * 2 - 1;
    }
  };
  reach(0);
  return { group, reach, textures };
}
