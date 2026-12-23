import * as THREE from "three";
import { clamp, createRandom, curvePoint, smooth } from "./math";
import { createPerson, type Person } from "./person";

/**
 * The marketplace wall: a long wall of solution pictures that curves round to a
 * person standing in a pool of light. The camera flies along it as the visitor
 * scrolls, then the person points and one picture at a time comes forward.
 */
const RADIUS = 13;
const RUN = 80;
const COLUMN = 1.62;
const ROW = 1.06;
const ROWS = 12;
const COLUMNS = Math.floor((RUN + Math.PI * RADIUS + 16) / COLUMN);
const BACKGROUND = "vec3(.039, .02, .02)";

/** Camera flight: [progress, position x y z, look-at x y z]. */
const FLIGHT = [
  [0, -10.1, 4.6, 70, -8.2, 5.9, 30],
  [0.28, -8.8, 4, 45, -3, 4.8, 2],
  [0.52, -5.4, 4.6, 22, 0, 3.6, -5],
  [0.72, -1.6, 13.5, 8.5, 0.3, 0.2, -3.4],
  [0.86, -0.2, 7.6, 7, 0.4, 1.6, -7],
  [1, 0, 1.75, 3.7, 0, 2.75, -13],
];
const FLIGHT_POSITIONS = FLIGHT.map((k) => new THREE.Vector3(k[1], k[2], k[3]));
const FLIGHT_TARGETS = FLIGHT.map((k) => new THREE.Vector3(k[4], k[5], k[6]));

export type WallView = {
  /** 0 = start of the wall, 1 = standing behind the person. */
  flight: number;
  /** 0 to 1 through the part where solutions come forward. */
  picking: number;
  visible: number;
  small: boolean;
  still: boolean;
  time: number;
  dt: number;
  /** Mouse position, -1 to 1. */
  lean: { x: number; y: number };
};

export type Wall = ReturnType<typeof createWall>;

export function createWall({ renderer, manager, small, pictures }: { renderer: THREE.WebGLRenderer; manager: THREE.LoadingManager; small: boolean; pictures: string[] }) {
  const random = createRandom(11);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 160);
  const loader = new THREE.TextureLoader(manager).setPath("/scene/");
  const load = (file: string) => {
    const t = loader.load(file);
    t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    return t;
  };

  /* The wall */
  const atlas = load("wall.jpg");
  const uniforms = {
    atlas: { value: atlas },
    visible: { value: 0 },
    dim: { value: 0 },
    time: { value: 0 },
    eye: { value: new THREE.Vector3() },
    hidden: { value: -1 },
  };
  const tileMaterial = (mirrored: boolean) =>
    new THREE.ShaderMaterial({
      transparent: mirrored,
      depthWrite: !mirrored,
      side: mirrored ? THREE.BackSide : THREE.FrontSide,
      blending: mirrored ? THREE.AdditiveBlending : THREE.NormalBlending,
      uniforms,
      vertexShader: /* glsl */ `
        attribute vec4 cell; // picture column, picture row, random number, tile number
        varying vec2 vPicture, vTile;
        varying vec3 vWorld;
        varying float vSeed, vId;
        void main() {
          vTile = uv;
          vPicture = (cell.xy + .012 + uv * .976) / vec2(8., 6.);
          vSeed = cell.z;
          vId = cell.w;
          vec4 p = instanceMatrix * vec4(position, 1.);
          ${mirrored ? "p.y = -p.y - .02;" : ""}
          vWorld = p.xyz;
          gl_Position = projectionMatrix * viewMatrix * p;
        }`,
      fragmentShader: /* glsl */ `
        uniform sampler2D atlas;
        uniform float visible, dim, time, hidden;
        uniform vec3 eye;
        varying vec2 vPicture, vTile;
        varying vec3 vWorld;
        varying float vSeed, vId;
        void main() {
          if (abs(vId - hidden) < .5) discard;
          vec3 c = pow(texture2D(atlas, vPicture).rgb, vec3(1.18));
          float near = exp(-distance(vWorld, eye) * .024) * 1.6;
          float bay = .5 * exp(-length(vWorld.xz - vec2(0., -9.)) * .11) * smoothstep(13., 1., vWorld.y);
          float twinkle = .86 + .22 * sin(time * .5 + vSeed * 40.);
          float light = (.16 + near * mix(1., .5, dim) + bay) * twinkle * mix(1., .5, dim);
          vec2 b = abs(vTile - .5);
          float face = smoothstep(.5, .485, max(b.x, b.y));
          c = c * light * face + vec3(1., .5, .4) * (1. - face) * light * .2;
          ${mirrored ? "gl_FragColor = vec4(c * .2 * smoothstep(-4.5, 0., vWorld.y) * visible, 1.);" : `gl_FragColor = vec4(mix(${BACKGROUND}, c, visible), 1.);`}
        }`,
    });

  const placeAt = (distance: number): [x: number, z: number, turn: number] => {
    if (distance < RUN) return [-RADIUS, RUN - distance, Math.PI / 2];
    const along = distance - RUN;
    if (along < Math.PI * RADIUS) {
      const a = Math.PI - along / RADIUS;
      return [Math.cos(a) * RADIUS, -Math.sin(a) * RADIUS, Math.atan2(-Math.cos(a), Math.sin(a))];
    }
    return [RADIUS, along - Math.PI * RADIUS, -Math.PI / 2];
  };
  const total = COLUMNS * ROWS;
  const cells = new Float32Array(total * 4);
  const tile = new THREE.PlaneGeometry(1.52, 0.95);
  const front = new THREE.InstancedMesh(tile, tileMaterial(false), total);
  const reflection = new THREE.InstancedMesh(tile, tileMaterial(true), total);
  const holder = new THREE.Object3D();
  const wanted = new THREE.Vector3(-1.8, 3.6, -RADIUS);
  const recent: number[] = [];
  let pickedTile = 0;
  let nearest = Infinity;
  for (let i = 0; i < total; i++) {
    const [x, z, turn] = placeAt((Math.floor(i / ROWS) + 0.5) * COLUMN);
    holder.position.set(x, 0.75 + (i % ROWS) * ROW, z);
    holder.rotation.y = turn;
    holder.updateMatrix();
    front.setMatrixAt(i, holder.matrix);
    reflection.setMatrixAt(i, holder.matrix);
    // Avoid showing the same picture twice close together. Row 0 holds the photo tiles.
    let column = 0;
    let row = 0;
    for (let tries = 0; tries < 9; tries++) {
      column = Math.floor(random() * 8);
      row = random() < 0.09 ? 0 : 1 + Math.floor(random() * 5);
      if (!recent.includes(column + row * 8)) break;
    }
    recent.push(column + row * 8);
    if (recent.length > 14) recent.shift();
    cells.set([column, row, random(), i], i * 4);
    const d = holder.position.distanceTo(wanted);
    if (d < nearest) [nearest, pickedTile] = [d, i];
  }
  tile.setAttribute("cell", new THREE.InstancedBufferAttribute(cells, 4));
  front.frustumCulled = reflection.frustumCulled = false;
  scene.add(front, reflection);

  /* Floor with the pool of light, and the person's shadow */
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(60, 130),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms,
      vertexShader: "varying vec3 w; void main() { vec4 p = modelMatrix * vec4(position, 1.); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }",
      fragmentShader: /* glsl */ `
        uniform float visible;
        varying vec3 w;
        void main() {
          float d = length((w.xz - vec2(.2, -3.)) * vec2(1., .92));
          float p = smoothstep(7.6, .6, d);
          p = p * p * .95 + .13 * smoothstep(12., 3., d);
          vec3 c = mix(vec3(.55, .09, .04), vec3(1., .86, .74), smoothstep(.12, .9, p)) * p;
          gl_FragColor = vec4(c * visible, .35 + .62 * p);
        }`,
    }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.z = 35;
  floor.renderOrder = 1;
  const shadowMaterial = new THREE.ShadowMaterial({ opacity: 0.62 });
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), shadowMaterial);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(0, 0.01, -3);
  shadow.receiveShadow = true;
  shadow.renderOrder = 2;
  scene.add(floor, shadow);

  /* Lights: ambient, spotlight, red rim light, soft light from behind the camera */
  const spot = new THREE.SpotLight(0xfff0e2, 2.6, 26, 0.5, 0.7, 1.1);
  spot.position.set(-3.4, 9.5, -5.4);
  spot.target.position.set(0.5, 0.6, -3);
  spot.castShadow = true;
  spot.shadow.mapSize.setScalar(small ? 512 : 1024);
  spot.shadow.camera.near = 3;
  spot.shadow.camera.far = 18;
  spot.shadow.bias = -0.0007;
  spot.shadow.normalBias = 0.015;
  const rim = new THREE.PointLight(0xff3a1c, 1.7, 9, 1.4);
  rim.position.set(2.8, 2.2, -5);
  const back = new THREE.DirectionalLight(0xffd8cc, 0.32);
  back.position.set(-2, 3, 6);
  const lights: Array<[THREE.Light, number]> = [[new THREE.AmbientLight(0xffe2d8), 0.22], [spot, 2.6], [rim, 1.7], [back, 0.32]];
  scene.add(spot.target, ...lights.map(([light]) => light));

  /* The person arrives when the file has loaded; the wall works without them. */
  let person: Person | null = null;
  new THREE.FileLoader(manager)
    .setResponseType("arraybuffer")
    .setPath("/scene/")
    .load("person.bin", (data) => {
      person = createPerson(data as ArrayBuffer, (file, colour = true) => {
        const t = load(file);
        if (colour) t.encoding = THREE.sRGBEncoding;
        return t;
      });
      person.group.position.set(small ? 0.05 : 0.2, 0, -3);
      person.group.rotation.y = Math.PI + 0.16;
      scene.add(person.group);
    });

  /* The solution that comes forward, revealed slat by slat */
  const solutions = pictures.map((file) => load(file));
  const cardUniforms = { before: { value: solutions[0] }, after: { value: solutions[0] }, reveal: { value: 1 }, visible: { value: 0 }, sheen: { value: 0 } };
  const card = new THREE.Mesh(
    new THREE.PlaneGeometry(1.6, 1),
    new THREE.ShaderMaterial({
      uniforms: cardUniforms,
      vertexShader: "varying vec2 u; void main() { u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
      fragmentShader: /* glsl */ `
        uniform sampler2D before, after;
        uniform float reveal, visible, sheen;
        varying vec2 u;
        void main() {
          float slats = 11.;
          float i = floor(u.x * slats);
          float f = fract(u.x * slats);
          float s = clamp(reveal * 1.75 - i / slats * .75, 0., 1.);
          s = s * s * (3. - 2. * s);
          float moving = step(.002, s) * step(s, .998);
          vec3 c = mix(texture2D(before, u).rgb, texture2D(after, u).rgb, s >= .998 ? 1. : step(1. - u.y, s));
          c += moving * (smoothstep(.06, 0., min(f, 1. - f)) * .65 + smoothstep(.02, 0., abs(1. - u.y - s)) * .8);
          c += vec3(1., .93, .9) * .17 * smoothstep(.22, 0., abs(u.x + u.y * .55 - sheen));
          vec2 e = abs(u - .5);
          c = mix(c, vec3(1., .9, .86), smoothstep(-.008, -.004, max(e.x * 1.6 - .8, e.y - .5)) * .85);
          gl_FragColor = vec4(mix(${BACKGROUND}, c, visible), 1.);
        }`,
    }),
  );
  card.visible = false;
  scene.add(card);
  const tileMatrix = new THREE.Matrix4();
  front.getMatrixAt(pickedTile, tileMatrix);
  const tilePosition = new THREE.Vector3().setFromMatrixPosition(tileMatrix);
  const tileTurn = new THREE.Quaternion().setFromRotationMatrix(tileMatrix);

  let reach = 0;
  let reveal = 1;
  const showSolution = (i: number, instantly: boolean) => {
    cardUniforms.before.value = cardUniforms.after.value;
    cardUniforms.after.value = solutions[i];
    reveal = instantly ? 1 : 0;
    // The arm drops a little and points again.
    reach = Math.min(reach, 0.55);
  };

  const target = new THREE.Vector3();
  const forward = new THREE.Vector3();
  const turn = new THREE.Quaternion();
  const tilt = new THREE.Euler();
  let flight = 0;
  let lastPose = -1;

  const render = ({ flight: goal, picking, visible, small, still, time, dt, lean }: WallView) => {
    flight += (goal - flight) * (still || Math.abs(goal - flight) > 0.4 ? 1 : 1 - Math.exp(-dt / 110));
    let i = 0;
    while (i < FLIGHT.length - 2 && flight > FLIGHT[i + 1][0]) i++;
    const u = clamp((flight - FLIGHT[i][0]) / (FLIGHT[i + 1][0] - FLIGHT[i][0]));
    curvePoint(FLIGHT_POSITIONS, i, u, camera.position);
    curvePoint(FLIGHT_TARGETS, i, u, target);
    camera.position.x += lean.x * 0.22;
    camera.position.y += lean.y * 0.12;
    target.x += lean.x * 0.5;
    const arrived = small ? smooth(0.8, 1, flight) : 0;
    camera.fov = 38 + 14 * arrived;
    // On phones, lift the picture so the text below doesn't cover the person.
    if (arrived) camera.setViewOffset(1000, 1000, 0, 140 * arrived, 1000, 1000);
    else camera.clearViewOffset();
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    camera.lookAt(target);
    camera.updateMatrixWorld();

    const forwardness = smooth(0, 0.085, picking);
    uniforms.visible.value = visible;
    uniforms.dim.value = forwardness;
    uniforms.time.value = time;
    uniforms.eye.value.copy(camera.position);
    uniforms.hidden.value = forwardness > 0 ? pickedTile : -1;
    for (const [light, strength] of lights) light.intensity = strength * visible;
    shadowMaterial.opacity = 0.62 * visible;

    reach += ((picking > 0.004 ? 1 : 0) - reach) * (still ? 1 : 1 - Math.exp(-dt / 260));
    if (person) {
      person.reach(clamp(reach));
      person.group.rotation.y = Math.PI + 0.16 + (still ? 0 : Math.sin(time * 0.7) * 0.012);
      person.group.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        o.material.transparent = visible < 1;
        o.material.opacity = visible;
      });
      // The shadow is only redrawn when the person moves.
      const pose = Math.round(reach * 80) + (small ? 0 : Math.round(time * 8) * 1000);
      if (pose !== lastPose) renderer.shadowMap.needsUpdate = true;
      lastPose = pose;
    }

    card.visible = forwardness > 0;
    if (card.visible) {
      reveal = Math.min(1, reveal + dt / 900);
      cardUniforms.reveal.value = reveal;
      cardUniforms.visible.value = visible;
      cardUniforms.sheen.value = 0.2 + (still ? 0 : ((time * 0.11) % 1) * 2.2) + lean.x * 0.12;
      const distance = 8.7;
      const halfHeight = Math.tan((camera.fov * Math.PI) / 360) * distance;
      const halfWidth = halfHeight * camera.aspect;
      const width = small ? Math.min(halfWidth * 1.72, halfHeight * 1.2) : Math.min(halfWidth * 0.98, halfHeight * 1.5);
      forward.set(small ? 0 : -halfWidth * 0.36, small ? halfHeight * 0.13 : halfHeight * 0.3, -distance).applyMatrix4(camera.matrixWorld);
      const e = 1 - Math.pow(1 - forwardness, 3);
      card.position.copy(tilePosition).lerp(forward, e);
      turn.setFromEuler(tilt.set(-lean.y * 0.05, 0.13 + lean.x * 0.09, -0.012)).premultiply(camera.quaternion);
      card.quaternion.copy(tileTurn).slerp(turn, e);
      card.scale.setScalar(0.95 + (width / 1.6 - 0.95) * e);
    }
    renderer.render(scene, camera);
  };

  /** Draw everything once into a single pixel, so nothing has to be prepared while scrolling. */
  const drawOnce = () => {
    const culled: THREE.Object3D[] = [];
    scene.traverse((o) => {
      if (!o.frustumCulled) return;
      culled.push(o);
      o.frustumCulled = false;
    });
    card.visible = true;
    camera.position.set(0, 1.75, 3.7);
    camera.lookAt(0, 2.75, -13);
    renderer.setScissorTest(true);
    renderer.setScissor(0, 0, 1, 1);
    for (const transparent of [true, false]) {
      person?.group.traverse((o) => {
        if (o instanceof THREE.Mesh) o.material.transparent = transparent;
      });
      renderer.shadowMap.needsUpdate = true;
      renderer.render(scene, camera);
    }
    renderer.setScissorTest(false);
    card.visible = false;
    for (const o of culled) o.frustumCulled = true;
  };

  let aspect = 1;
  return {
    scene,
    render,
    showSolution,
    resize: (value: number) => void (aspect = value),
    /** Small jobs that get the pictures onto the graphics chip, to be done one per frame. */
    preparation: (): Array<() => void> => [
      ...[atlas, ...solutions, ...(person?.textures ?? [])].map((t) => () => {
        if (t.image) renderer.initTexture(t);
      }),
      drawOnce,
    ],
  };
}
