import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { W, D, Router, rng, instanced, breather, clamp, smooth, mix } from './util.js';
import { paintBoard, dieArt, markText, lidArt } from './art.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const CHIPS = [
  { x: -21, z: -8.5, s: 7, hues: [165, 190, 40] },
  { x: -23, z: 3.5, s: 6, hues: [205, 230, 30] },
  { x: -15.5, z: 13, s: 6.4, hues: [28, 12, 48] },
  { x: 20.5, z: -7, s: 6.4, hues: [280, 320, 35] },
  { x: 23.5, z: 5, s: 7, hues: [130, 170, 50] },
  { x: 14.5, z: 13.5, s: 6, hues: [340, 15, 200] },
];
const HEAT = { x: 0, z: -16.2, pitch: 0.53, w: 30, d: 5.2 };

// chapters: 0 hero, 1 stack, 2..7 chips, 8 timeline, 9 work, 10 github, 11 stats, 12 contact
// every stop looks down at the board, so its edge never comes into view
function cameras(mobile) {
  const at = (x, y, z, dist, el, az, sx, sy, fov) => {
    const e = (el * Math.PI) / 180,
      a = (az * Math.PI) / 180,
      t = V(x, y, z);
    return { t, p: V(x + dist * Math.sin(a) * Math.cos(e), y + dist * Math.sin(e), z + dist * Math.cos(a) * Math.cos(e)), sx, sy, fov };
  };
  const k = [at(1, 0, -0.5, 47, 58, -20, 0.03, 0, 36), at(0, 0.8, -0.6, 27, 60, -14, 0.21, 0, 34)];
  CHIPS.forEach((c, i) => {
    const left = i % 2 === 1;
    k.push(at(c.x, 1.2, c.z - 1.2, 24, 56, (left ? -20 : 20) + (i - 2) * 3, left ? -0.2 : 0.2, 0.01, 34));
  });
  k.push(
    at(1, 0.4, 12, 27, 60, 14, 0, 0.17, 38),
    at(-15, 0, 3, 34, 68, -8, 0, 0, 38),
    at(0, 1.2, HEAT.z, 30, 43, 9, 0, 0.24, 42),
    at(14, 0, -12, 34, 64, 12, 0, 0, 38),
    at(-1, 0, 16, 30, 58, -10, 0, 0.13, 38),
  );
  if (mobile)
    k.forEach((c, i) => {
      c.sx = 0;
      c.sy = i ? 0.18 : -0.2;
      const m = i < 1 ? 1.15 : i < 8 ? 1.4 : i === 10 ? 1.8 : 1.15;
      c.p.sub(c.t).multiplyScalar(m).add(c.t);
    });
  return k;
}

export async function mount(opt) {
  const { canvas, days, projects, mobile, reduced, light } = opt;
  // which camera stops the page uses, in scroll order; chapter numbers index into this list
  const stops = opt.stops ?? Array.from({ length: 13 }, (_, i) => i);
  const heatStop = stops.indexOf(10);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  // the board is built in short steps with a breather in between, so the page never freezes
  let since = performance.now();
  const rest = async () => {
    if (performance.now() - since > 8) await breather();
    since = performance.now();
    if (!opt.cancelled?.()) return;
    renderer.dispose();
    renderer.forceContextLoss();
    throw new Error('No longer needed');
  };
  let PR = Math.min(window.devicePixelRatio || 1, 1.25);
  renderer.setPixelRatio(PR);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = light ? 0.92 : 1.4;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const scene = new THREE.Scene();
  const air = light ? '#cfcdc6' : '#0e1011';
  scene.background = new THREE.Color(air);
  scene.fog = new THREE.FogExp2(air, 0.0095);
  const cam = new THREE.PerspectiveCamera(36, 1, 0.5, 220);

  // studio: softboxes baked into the reflections
  {
    const s = new THREE.Scene(),
      box = (c, i, x, y, z, w, h) => {
        const m = new THREE.Mesh(
          new THREE.PlaneGeometry(w, h),
          new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: 2 }),
        );
        m.position.set(x, y, z);
        m.lookAt(0, 0, 0);
        s.add(m);
      };
    s.background = new THREE.Color(light ? '#8d8d8a' : '#1c1e20');
    box('#ffe9cc', 1.3, 0, 3.4, -13, 26, 3.2);
    box('#e6ecef', 0.9, 13, 3, 0, 22, 2.4);
    box('#dff5ff', 2.8, -8, 9, -7, 9, 3);
    box('#ffe0b4', 3.4, 11, 5, 3, 2.4, 8);
    box('#e9eef2', 1.8, 0, 4, 13, 12, 1.4);
    box('#ffffff', 2.4, 2, 13, 0, 2.6, 7);
    box('#ff8a4a', 3, -13, 2, 5, 1.6, 4);
    const g = new THREE.PMREMGenerator(renderer);
    scene.environment = g.fromScene(s, 0.03).texture;
    scene.environmentIntensity = 0.75;
  }
  await rest();
  const key = new THREE.DirectionalLight('#f3f6fa', 2.9);
  key.position.set(-36, 30, 15);
  key.castShadow = true;
  key.shadow.mapSize.setScalar(mobile ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -38, right: 38, top: 30, bottom: -30, near: 5, far: 95 });
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.05;
  const rim = new THREE.DirectionalLight('#ffb978', 1.3);
  rim.position.set(34, 14, 6);
  const probe = new THREE.PointLight('#fff0d8', 0, 16, 1.6);
  probe.position.y = 3;
  scene.add(key, rim, probe);

  const std = (color, metalness, roughness, extra) => new THREE.MeshStandardMaterial({ color, metalness, roughness, ...extra });
  const M = {
    epoxy: std('#1b1d1f', 0.0, 0.78),
    tin: std('#b9c0c2', 1, 0.46),
    gold: std('#e0aa48', 1, 0.38),
    alu: std('#9aa3a6', 1, 0.52),
    dark: std('#0b0e10', 0.3, 0.6),
    ferrite: std('#3a3d3f', 0.1, 0.8),
    white: std('#ffffff', 0.05, 0.55),
    plastic: std('#131516', 0.0, 0.7),
    copper: std('#c8703a', 1, 0.3),
    tinted: std('#ffffff', 0.1, 0.45),
  };
  const world = new THREE.Group(),
    top = new THREE.Group();
  world.add(top);
  scene.add(world);
  const mesh = (g, m, x, y, z, parent = top) => {
    const o = new THREE.Mesh(g, m);
    o.position.set(x, y, z);
    o.castShadow = o.receiveShadow = true;
    parent.add(o);
    return o;
  };
  const rb = (w, h, d, r = 0.12) => new RoundedBoxGeometry(w, h, d, 2, r);

  // ------- placement
  const R = new Router(11),
    r = rng(23),
    pads = [],
    silk = [],
    labels = [],
    vias = [],
    solid = [];
  const place = (x, z, w, d, pad = 0.35) => {
    R.block(x, z, w + pad * 2, d + pad * 2);
    solid.push([x, z, w, d]);
  };
  place(0, 0, 10, 10, 0.2);
  CHIPS.forEach((c) => place(c.x, c.z, c.s + 1.6, c.s + 1.6, 0.1));
  place(HEAT.x, HEAT.z, HEAT.w, HEAT.d, 0.2);
  silk.push({ x: 0, z: 0, w: 11, d: 11 }, { x: HEAT.x, z: HEAT.z, w: HEAT.w + 0.7, d: HEAT.d + 0.7 });

  // power stage behind the processor
  const coils = [],
    cans = [],
    fets = [];
  for (let i = 0; i < 7; i++) {
    const x = -7.5 + i * 2.5;
    coils.push({ x, z: -9.6 });
    place(x, -9.6, 1.8, 1.8, 0.15);
    fets.push({ x, z: -7.7 });
    place(x, -7.7, 1.4, 0.9, 0.1);
  }
  for (let i = 0; i < 9; i++) {
    const x = -10 + i * 2.5;
    cans.push({ x, z: -12, sy: 1 });
    place(x, -12, 1.5, 1.5, 0.1);
  }
  [
    [-28.5, -16.5],
    [-26.3, -16.5],
    [-24.1, -16.5],
    [-28.5, -14.2],
    [-26.3, -14.2],
    [28.7, 12],
    [28.7, 14.2],
    [28.7, 16.4],
    [26.4, 14.2],
    [26.4, 16.4],
    [-11.3, 6.5],
    [-11.3, 8.6],
  ].forEach(([x, z]) => {
    cans.push({ x, z, sy: 1.25 });
    place(x, z, 1.5, 1.5, 0.1);
  });
  const sinks = [
    [-14, -3.2, 3.4, 6],
    [12, 6.6, 4, 3.2],
  ];
  sinks.forEach(([x, z, w, d]) => place(x, z, w, d));
  const dimm = [
    [8.4, -0.5],
    [10, -0.5],
  ];
  dimm.forEach(([x, z]) => place(x, z, 0.9, 12, 0.1));
  const toroids = [
    [-20, -16.4],
    [19.5, -16],
    [23.4, -16],
  ];
  toroids.forEach(([x, z]) => place(x, z, 3, 3, 0.15));
  place(5.6, 14.4, 6, 6, 0.1); // coin cell
  place(-4.2, 13.2, 3.4, 1.5);
  place(-24.6, 8.75, 8.4, 0.9, 0);
  const ports = [
    [-30.8, -9.5, 3.4, 4],
    [-30.8, -4, 3.4, 3],
    [-30.8, 10, 3.4, 4],
    [-30.8, 15, 3.4, 3],
  ];
  ports.forEach(([x, z, w, d]) => place(x, z, w, d));
  place(30, -8.5, 2.6, 12); // main power header
  const headers = [
    [-8.6, 18.2, 10, 2],
    [20.5, 19, 12, 2],
    [12.6, -9, 2, 6],
  ];
  headers.forEach(([x, z, w, d]) => place(x, z, w * 0.5 + 0.2, d * 0.5 + 0.2, 0.15));
  const holes = [
    [-30, -19],
    [30, -19],
    [-30, 19],
    [30, 19],
    [-12.8, -18.8 + 37.6],
  ];
  holes.slice(0, 4).forEach(([x, z]) => {
    place(x, z, 2.2, 2.2, 0);
    vias.push([x, z, 1]);
  });

  // small parts: decoupling rings, then aligned clusters wherever there is room
  const smd = [];
  const addSmd = (x, z, rot, big) => {
    const l = big ? 0.9 : 0.62,
      w = big ? 0.5 : 0.34,
      fw = rot ? w : l,
      fd = rot ? l : w;
    if (!R.free(x, z, fw + 0.24, fd + 0.24)) return false;
    R.block(x, z, fw, fd);
    const kind = r();
    smd.push({ x, z, r: rot ? Math.PI / 2 : 0, l, w, kind });
    const o = l * 0.42;
    pads.push(
      rot ? { x, z: z - o, w: w * 1.25, d: l * 0.36 } : { x: x - o, z, w: l * 0.36, d: w * 1.25 },
      rot ? { x, z: z + o, w: w * 1.25, d: l * 0.36 } : { x: x + o, z, w: l * 0.36, d: w * 1.25 },
    );
    return true;
  };
  [{ x: 0, z: 0, s: 10.6 }, ...CHIPS.map((c) => ({ x: c.x, z: c.z, s: c.s + 2.2 }))].forEach((c) => {
    for (let i = -4; i <= 4; i++)
      if (r() < 0.8) {
        const q = (i * c.s) / 9.5,
          e = c.s / 2 + 0.8;
        if (i % 3) {
          addSmd(c.x + q, c.z - e, true);
          addSmd(c.x + q, c.z + e, true);
        }
        if (i % 4) {
          addSmd(c.x - e, c.z + q, false);
          addSmd(c.x + e, c.z + q, false);
        }
      }
  });
  let ref = 1;
  for (let k = 0; k < 420 && smd.length < (mobile ? 360 : 560); k++) {
    const x = (r() - 0.5) * (W - 5),
      z = (r() - 0.5) * (D - 5),
      rot = r() < 0.5,
      n = 2 + ((r() * 7) | 0),
      big = r() < 0.25,
      st = big ? 1 : 0.75;
    let ok = 0;
    for (let i = 0; i < n; i++) ok += addSmd(rot ? x + i * st : x, rot ? z : z + i * st, rot, big) ? 1 : 0;
    if (ok > 1) labels.push({ x: rot ? x - 0.75 : x, z: rot ? z : z - 0.7, s: 0.34, text: (r() < 0.5 ? 'R' : 'C') + ref++ });
  }

  // ------- routing
  const nets = [];
  const sideX = (c) => Math.sign(c.x);
  for (const [k, c] of CHIPS.entries()) {
    await rest();
    const n = mobile ? 10 : 16,
      s = sideX(c);
    for (let i = 0; i < n; i++) {
      const o = (i - (n - 1) / 2) * 0.26,
        front = k === 2 || k === 5;
      const a = front ? [c.x + (i - (n - 1) / 2) * 0.27, c.z - c.s / 2 - 0.95] : [c.x - s * (c.s / 2 + 0.95), c.z + o];
      const b = front ? [s * (1.2 + i * 0.25), 5.35] : [s * 5.35, (k % 3 ? 1.1 : -4) + i * 0.25];
      const p = R.route(b[0], b[1], a[0], a[1]);
      if (p) nets.push({ p, g: k });
    }
  }
  await rest();
  for (let i = 0; i < (mobile ? 16 : 34); i++) {
    const p = R.route(-4.4 + i * 0.26, -5.35, HEAT.x - 13 + i * 0.77, HEAT.z + HEAT.d / 2 + 0.5);
    if (p) nets.push({ p, g: 6 });
  }
  await rest();
  const fills = R.fill(mobile ? 2600 : 9000);
  fills.forEach((p) => {
    vias.push([...p[0], 0.13], [...p[p.length - 1], 0.13]);
  });

  // ------- pads and printing
  const pins = [];
  CHIPS.forEach((c, k) => {
    const n = 16,
      e = c.s / 2,
      pt = (c.s - 1) / (n - 1);
    for (let i = 0; i < n; i++) {
      const o = -(c.s - 1) / 2 + i * pt;
      [
        [c.x + o, c.z + e, 0],
        [c.x + o, c.z - e, Math.PI],
        [c.x + e, c.z + o, Math.PI / 2],
        [c.x - e, c.z + o, -Math.PI / 2],
      ].forEach(([x, z, q]) => {
        pins.push({ x, z, r: q });
        const dx = Math.sin(q),
          dz = Math.cos(q);
        pads.push({ x: x + dx * 0.6, z: z + dz * 0.6, w: Math.abs(dx) ? 0.55 : 0.2, d: Math.abs(dz) > 0.5 ? 0.55 : 0.2 });
      });
    }
    silk.push({ x: c.x, z: c.z, w: c.s + 2.1, d: c.s + 2.1 });
    labels.push({ x: c.x - c.s / 2, z: c.z + c.s / 2 + 1.5, s: 0.62, text: 'U' + (k + 1), align: 'left' });
  });
  for (let i = 0; i < 44; i++) {
    const x = -14 + i * 0.65;
    if (Math.abs(x - 7.5) < 0.6) continue;
    pads.push({ x, z: 20.05, w: 0.42, d: 1.7 });
  }
  coils.concat(cans).forEach((c) => silk.push({ x: c.x, z: c.z, circle: 1.02 }));
  toroids.forEach(([x, z]) => silk.push({ x, z, circle: 1.75 }));
  silk.push({ x: 5.6, z: 14.4, circle: 3.15, t: 0.09 });
  labels.push(
    { x: -28.8, z: 8.75, s: 0.9, text: 'DIVYESH MANGLA', align: 'left', w: 700 },
    { x: 22, z: 10.8, s: 0.6, text: 'divyeshmangla.dev' },
    { x: 0, z: HEAT.z + 3.35, s: 0.55, text: 'CONTRIBUTION MEMORY  53 x 7' },
    { x: 4.8, z: 10.6, s: 0.55, text: 'BT1' },
    { x: -4.2, z: 14.7, s: 0.5, text: 'Y1 CLOCK' },
  );

  await rest();
  const art = paintBoard({ nets, fills, vias, pads, silk, labels, ppu: mobile ? 32 : 56, light });

  await rest();

  // ------- board surface, with live signals in the shader
  const U = {
    uSig: { value: art.sig },
    uTime: { value: 0 },
    uPower: { value: 1 },
    uWave: { value: reduced ? 99 : 0 },
    uPtr: { value: V(99, 0, 99) },
    uAct: { value: new Float32Array(7) },
    uShock: { value: new THREE.Vector4(0, 0, 99, 0) },
  };
  const surf = new THREE.MeshStandardMaterial({
    map: art.map,
    roughnessMap: art.orm,
    metalnessMap: art.orm,
    metalness: 1,
    roughness: 1,
    bumpMap: art.bump,
    bumpScale: 3.4,
  });
  surf.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vS; varying vec2 vB;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvS = uv; vB = position.xz;');
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
      varying vec2 vS; varying vec2 vB; uniform sampler2D uSig; uniform float uTime, uPower, uWave; uniform vec3 uPtr; uniform float uAct[7]; uniform vec4 uShock;`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
      vec3 sg = texture2D(uSig, vS).rgb;
      if (sg.b > .3) {
        float t = clamp(sg.r / sg.b, 0., 1.), id = sg.g / sg.b * 255., rr = length(vB);
        float ring = exp(-pow((rr - uWave) * .55, 2.)) * 2.2;
        float near = exp(-dot(vB - uPtr.xz, vB - uPtr.xz) / 14.);
        float sh = exp(-pow((length(vB - uShock.xy) - uShock.z) * .8, 2.)) * uShock.w;
        float lit = step(rr, uWave);
        vec3 c;
        if (id < 124.) {
          int k = int(clamp(floor(id / 16. + .5) - 1., 0., 6.)); float a = uAct[k];
          float x = fract(t * 1.6 - uTime * .42 + float(k) * .17);
          float pulse = pow(x, 9.) * 1.2;
          c = mix(vec3(1., .82, .56), k == 6 ? vec3(1., .36, .08) : vec3(1., .66, .24), a) * (pulse * (.55 + a * 3.2) + .012 + a * .26);
        } else {
          float h = (id - 128.) / 126., x = fract(t - uTime * (.08 + h * .14) - h * 9.);
          c = vec3(1., .84, .6) * (pow(x, 20.) * step(.55, h) * 1.7 + .006);
        }
        c += vec3(1., .86, .62) * (near * .5 + ring * .7 + sh * 1.3);
        totalEmissiveRadiance += c * smoothstep(.3, .75, sg.b) * uPower * lit;
      }`,
      );
  };
  const plane = new THREE.PlaneGeometry(W, D).rotateX(-Math.PI / 2);
  const face = new THREE.Mesh(plane, surf);
  face.receiveShadow = true;
  top.add(face);
  const slab = (h, mat, y, parent) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(W, h, D), mat);
    m.position.y = y;
    m.receiveShadow = m.castShadow = true;
    parent.add(m);
    return m;
  };
  slab(0.16, std(light ? '#c9c7c0' : '#101211', 0.05, 0.86), -0.09, top);
  // ------- processor: the lid opens on four quarters of silicon
  const cpu = new THREE.Group();
  top.add(cpu);
  // a flat shape with rounded corners, given as [x, y, radius], stood up to a height
  const plate = (points, height, bevel) => {
    const s = new THREE.Shape();
    points.forEach(([x, y, r], i) => {
      const p = new THREE.Vector2(x, y),
        toward = ([a, b]) => new THREE.Vector2(a, b).sub(p).setLength(r).add(p),
        from = toward(points.at(i - 1)),
        to = toward(points[(i + 1) % points.length]);
      if (i) s.lineTo(from.x, from.y);
      else s.moveTo(from.x, from.y);
      s.quadraticCurveTo(x, y, to.x, to.y);
    });
    s.closePath();
    return new THREE.ExtrudeGeometry(s, {
      depth: height - bevel * 2,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelOffset: -bevel,
      bevelSegments: 2,
      curveSegments: 7,
    })
      .translate(0, 0, bevel)
      .rotateX(-Math.PI / 2);
  };
  // flat gold faces the camera, so it needs some colour of its own
  const contact = std('#e6b65c', 0.35, 0.5);
  // the half that is given, and the same half turned around
  const both = (half) => [...half, ...half.map(([x, y, r]) => [-x, -y, r])];
  // the base, with its two locating notches
  mesh(
    plate(both([[-5, 5, 0.1], [-0.3, 5, 0.02], [-0.3, 4.72, 0.24], [0.3, 4.72, 0.24], [0.3, 5, 0.02], [5, 5, 0.1]]), 0.3, 0.03),
    std(light ? '#2f7f80' : '#0d4549', 0.15, 0.55),
    0,
    0.03,
    0,
    cpu,
  );
  mesh(
    new THREE.ShapeGeometry(new THREE.Shape([[-4.93, 4.93], [-4.93, 4.33], [-4.33, 4.93]].map((p) => new THREE.Vector2(...p)))).rotateX(-Math.PI / 2),
    contact,
    0,
    0.336,
    0,
    cpu,
  );
  mesh(rb(7.1, 0.26, 7.1, 0.08), M.epoxy, 0, 0.44, 0, cpu);
  mesh(new THREE.BoxGeometry(7, 0.04, 7), M.gold, 0, 0.585, 0, cpu);
  const quads = [];
  for (const [i, [a, b, hues]] of [
    [-1, -1, [205, 190, 225]],
    [1, -1, [28, 14, 44]],
    [-1, 1, [285, 310, 260]],
    [1, 1, [140, 165, 95]],
  ].entries()) {
    await rest();
    const art = dieArt(31 + i, hues),
      m = std('#ffffff', 0.5, 0.32, { map: art, emissive: new THREE.Color('#ffffff'), emissiveMap: art, emissiveIntensity: 0 });
    mesh(new THREE.BoxGeometry(2.5, 0.16, 2.5), [M.dark, M.dark, m, M.dark, M.dark, M.dark], a * 1.34, 0.69, b * 1.34, cpu);
    quads.push(m);
  }
  await rest();
  {
    const w = [];
    for (let i = 0; i < 21; i++)
      for (let q = 0; q < 4; q++) {
        const o = i / 20 - 0.5,
          a = V(o * 5, 0.77, 2.55),
          b = V(o * 6.6, 0.61, 3.45),
          m = V((a.x + b.x) / 2, 1.2, 2.9);
        w.push(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, m, b), 7, 0.018, 4).rotateY((q * Math.PI) / 2));
      }
    mesh(mergeGeometries(w), M.gold, 0, 0, 0, cpu);
  }
  const cpuLid = new THREE.Group();
  cpu.add(cpuLid);
  {
    // eight legs with gaps between them: a low rim, and a raised top cut from the same outline
    const outline = (edge, corner) =>
      both([
        [-edge, edge, corner],
        [-2.93, edge, 0.1],
        [-2.93, 3.62, 0.24],
        [-0.45, 3.62, 0.24],
        [-0.45, edge, 0.12],
        [0.45, edge, 0.12],
        [0.45, 3.62, 0.24],
        [2.93, 3.62, 0.24],
        [2.93, edge, 0.1],
        [edge, edge, corner],
        [edge, 2.93, 0.1],
        [3.62, 2.93, 0.24],
        [3.62, 1.02, 0.24],
        [edge, 1.02, 0.12],
        [edge, -1.02, 0.12],
        [3.62, -1.02, 0.24],
        [3.62, -2.93, 0.24],
        [edge, -2.93, 0.1],
      ]);
    const nickel = std('#dcdbd7', 0.72, 0.4),
      print = lidArt('DM', 'Divyesh Mangla');
    print.repeat.set(1 / 8.4, 1 / 8.4);
    print.offset.set(0.5, 0.5);
    mesh(plate(outline(4.6, 1.15), 0.44, 0.05), nickel, 0, 0.33, 0, cpuLid);
    mesh(plate(outline(4.2, 0.8), 0.5, 0.06), [std('#ffffff', 0.72, 0.42, { map: print }), nickel], 0, 0.74, 0, cpuLid);
  }
  {
    // what shows through the gaps: bare gold pads at the sides, capacitors along the front
    const pads = [],
      caps = [],
      ends = [];
    const cap = (x, z) => {
      caps.push({ x, y: 0.41, z });
      ends.push({ x, y: 0.41, z: z - 0.1 }, { x, y: 0.41, z: z + 0.1 });
    };
    for (const s of [-1, 1])
      for (let row = 0; row < 4; row++) {
        for (let k = 0; k < 4; k++) pads.push({ x: s * (3.86 + k * 0.21), y: 0.335, z: -2.42 + row * 0.29 });
        for (let k = 0; k < 2; k++) pads.push({ x: s * (4.28 + k * 0.21), y: 0.335, z: 1.55 + row * 0.29 });
        cap(s * 3.98, 1.55 + row * 0.29);
      }
    for (const from of [-2.35, 1.05]) for (let row = 0; row < 3; row++) for (let k = 0; k < 5; k++) cap(from + k * 0.31, 3.86 + row * 0.35);
    cpu.add(
      instanced(new THREE.BoxGeometry(0.12, 0.02, 0.19), contact, pads),
      instanced(new THREE.BoxGeometry(0.17, 0.15, 0.14), std('#a07a4e', 0.1, 0.6), caps),
      instanced(new THREE.BoxGeometry(0.18, 0.16, 0.07), M.tin, ends),
    );
  }
  const cpuGlow = new THREE.PointLight('#ffe2b0', 0, 12, 1.8);
  cpuGlow.position.set(0, 5, 3);
  cpu.add(cpuGlow);

  // ------- project chips: lid, die, bond wires
  const pinG = (() => {
    const p = [
      new THREE.BoxGeometry(0.17, 0.06, 0.36).translate(0, 0.42, 0.14),
      new THREE.BoxGeometry(0.17, 0.4, 0.06).translate(0, 0.24, 0.33),
      new THREE.BoxGeometry(0.17, 0.06, 0.38).translate(0, 0.05, 0.5),
    ];
    return mergeGeometries(p);
  })();
  top.add(instanced(pinG, M.tin, pins));
  const chips = [];
  for (const [k, c] of CHIPS.entries()) {
    await rest();
    // only a chip the camera visits is ever opened, so only that one needs an inside
    const opens = stops.includes(k + 2);
    const g = new THREE.Group();
    g.position.set(c.x, 0, c.z);
    top.add(g);
    const s = c.s;
    mesh(rb(s, 0.42, s, 0.08), M.epoxy, 0, 0.32, 0, g);
    let dm = null;
    if (opens) {
      mesh(new THREE.BoxGeometry(s * 0.72, 0.04, s * 0.72), M.gold, 0, 0.545, 0, g);
      const art = dieArt(k + 1, c.hues);
      dm = std('#ffffff', 0.55, 0.28, { map: art, emissive: new THREE.Color('#ffffff'), emissiveMap: art, emissiveIntensity: 0 });
      mesh(new THREE.BoxGeometry(s * 0.46, 0.14, s * 0.46), [M.dark, M.dark, dm, M.dark, M.dark, M.dark], 0, 0.63, 0, g);
      const wires = [];
      const nW = 13;
      for (let i = 0; i < nW; i++)
        for (let q = 0; q < 4; q++) {
          const o = i / (nW - 1) - 0.5,
            a = V(o * s * 0.42, 0.7, s * 0.215),
            b = V(o * s * 0.66, 0.57, s * 0.335),
            m = V((a.x + b.x) / 2, 1.08, s * 0.262);
          wires.push(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, m, b), 7, 0.017, 4).rotateY((q * Math.PI) / 2));
        }
      mesh(mergeGeometries(wires), M.gold, 0, 0, 0, g);
    }
    const lid = new THREE.Group();
    lid.position.y = 0.53;
    g.add(lid);
    const p = projects[k] || { name: 'U' + (k + 1), lang: '' };
    mesh(rb(s, 0.5, s, 0.1), M.epoxy, 0, 0.25, 0, lid);
    const f = new THREE.Mesh(
      new THREE.PlaneGeometry(s * 0.94, s * 0.94).rotateX(-Math.PI / 2),
      std('#ffffff', 0.0, 0.8, {
        map: markText(
          [
            [p.name, 74, 215],
            [p.lang, 44, 300],
            ['DM-' + String(k + 1).padStart(2, '0') + '  2026', 34, 392],
          ],
          { seed: k + 2 },
        ),
      }),
    );
    f.position.y = 0.504;
    f.receiveShadow = true;
    lid.add(f);
    const glow = new THREE.PointLight(new THREE.Color().setHSL(c.hues[0] / 360, 0.9, 0.6), 0, 9, 1.8);
    glow.position.set(0, 4.2, 2);
    // every light costs time on every pixel
    if (opens) g.add(glow);
    chips.push({ g, lid, dm, glow, open: 0, s, side: k % 2 ? -1 : 1 });
  }
  await rest();

  // ------- everything else on the board
  const at = (l, y) => l.map((p) => ({ ...p, y }));
  top.add(instanced(rb(1.75, 1.05, 1.75, 0.16), M.ferrite, at(coils, 0.56)), instanced(rb(1.35, 0.35, 0.85, 0.05), M.epoxy, at(fets, 0.2)));
  top.add(
    instanced(
      new THREE.CylinderGeometry(0.68, 0.68, 1.5, 26),
      M.plastic,
      cans.map((c) => ({ ...c, y: 0.8 * c.sy })),
    ),
    instanced(
      new THREE.CylinderGeometry(0.6, 0.66, 0.07, 26),
      M.alu,
      cans.map((c) => ({ x: c.x, z: c.z, y: 1.57 * c.sy })),
    ),
    instanced(
      new THREE.BoxGeometry(1.5, 0.14, 1.5),
      M.dark,
      at(
        cans.map((c) => ({ x: c.x, z: c.z })),
        0.08,
      ),
    ),
  );
  {
    const l = [];
    cans.forEach((c) => {
      l.push({ x: c.x, z: c.z, y: 1.61 * c.sy, r: 0.6 }, { x: c.x, z: c.z, y: 1.61 * c.sy, r: 0.6 + Math.PI / 2 });
    });
    top.add(instanced(new THREE.BoxGeometry(0.95, 0.015, 0.05), M.dark, l));
  }
  sinks.forEach(([x, z, w, d]) => {
    mesh(rb(w, 0.3, d, 0.05), M.dark, x, 0.5, z);
    mesh(rb(w * 0.8, 0.3, d * 0.8, 0.04), M.epoxy, x, 0.2, z);
    const n = Math.round(w / 0.34),
      l = [];
    for (let i = 0; i < n; i++) l.push({ x: x - w / 2 + 0.12 + (i * (w - 0.24)) / (n - 1), y: 1.65, z });
    top.add(instanced(new THREE.BoxGeometry(0.1, 2.1, d), std('#2c2e30', 0.85, 0.5), l));
  });
  dimm.forEach(([x, z]) => {
    mesh(rb(0.8, 0.75, 12, 0.06), M.plastic, x, 0.4, z);
    mesh(new THREE.BoxGeometry(0.14, 3.1, 11), std(light ? '#d3d1ca' : '#131514', 0.05, 0.8), x, 2, z);
    const l = [];
    for (let i = 0; i < 8; i++) for (const s of [-1, 1]) l.push({ x: x + s * 0.13, y: 2.35, z: z - 4.7 + i * 1.34 });
    top.add(instanced(rb(0.14, 1.5, 1.05, 0.02), M.epoxy, l));
    const g = [];
    for (let i = 0; i < 40; i++) for (const s of [-1, 1]) g.push({ x: x + s * 0.08, y: 0.95, z: z - 5.2 + i * 0.267 });
    top.add(instanced(new THREE.BoxGeometry(0.02, 0.4, 0.17), M.gold, g));
  });
  toroids.forEach(([x, z]) => {
    mesh(new THREE.TorusGeometry(1.05, 0.42, 12, 40).rotateX(Math.PI / 2), M.ferrite, x, 0.6, z);
    const l = [];
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2;
      l.push({ x: x + Math.cos(a) * 1.05, y: 0.6, z: z + Math.sin(a) * 1.05, r: -a });
    }
    top.add(instanced(new THREE.TorusGeometry(0.5, 0.075, 8, 22), M.copper, l));
  });
  mesh(new THREE.CylinderGeometry(2.7, 2.7, 0.7, 56), std('#cfd6d8', 1, 0.22), 5.6, 0.75, 14.4);
  mesh(new THREE.CylinderGeometry(3, 3.05, 0.45, 56), M.plastic, 5.6, 0.24, 14.4);
  mesh(rb(5.2, 0.12, 0.8, 0.04), M.gold, 5.6, 1.16, 14.4);
  mesh(rb(3.3, 0.95, 1.35, 0.45), std('#d5dbdc', 1, 0.2), -4.2, 0.55, 13.2);
  const shell = std('#6f7a7d', 1, 0.5);
  ports.forEach(([x, z, w, d], i) => {
    const hh = (i % 2 ? 1.5 : 2.3) + 0.06;
    for (const q of [-0.28, 0.28]) {
      mesh(new THREE.BoxGeometry(w * 0.5, 0.03, 0.16), M.dark, x - 0.6, hh, z + q * d);
      mesh(new THREE.BoxGeometry(0.5, 0.04, 0.5), M.dark, x - 1.2, hh, z + q * d * 0.4);
    }
    mesh(new THREE.BoxGeometry(0.05, 0.035, d * 0.94), M.dark, x + 0.35, hh, z);
    mesh(rb(w, i % 2 ? 1.5 : 2.3, d, 0.12), shell, x - 0.5, (i % 2 ? 1.5 : 2.3) / 2 + 0.05, z);
    mesh(new THREE.BoxGeometry(0.1, i % 2 ? 0.8 : 1.6, d * 0.8), M.dark, x - 0.5 - w / 2, i % 2 ? 0.8 : 1.2, z);
  });
  mesh(rb(2.4, 2, 11.6, 0.08), M.plastic, 30, 1.05, -8.5);
  {
    const l = [],
      g = [];
    for (let i = 0; i < 12; i++)
      for (const s of [-1, 1]) {
        l.push({ x: 30 + s * 0.55, y: 2.06, z: -13.6 + i * 0.93 });
        g.push({ x: 30 + s * 0.55, y: 1.8, z: -13.6 + i * 0.93 });
      }
    top.add(instanced(new THREE.BoxGeometry(0.72, 0.04, 0.72), M.dark, l), instanced(new THREE.BoxGeometry(0.2, 0.7, 0.2), M.gold, g));
  }
  {
    const l = [],
      b = [];
    headers.forEach(([x, z, nx, nz]) => {
      for (let i = 0; i < nx; i++)
        for (let j = 0; j < nz; j++) {
          const p = { x: x + (i - (nx - 1) / 2) * 0.5, z: z + (j - (nz - 1) / 2) * 0.5 };
          b.push({ ...p, y: 0.25 });
          l.push({ ...p, y: 0.85 });
        }
    });
    top.add(instanced(new THREE.BoxGeometry(0.47, 0.46, 0.47), M.plastic, b), instanced(new THREE.BoxGeometry(0.13, 1.5, 0.13), M.gold, l));
  }
  holes.slice(0, 4).forEach(([x, z]) => {
    mesh(new THREE.CylinderGeometry(0.85, 0.95, 0.4, 28), M.alu, x, 0.22, z);
    mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.06, 6), M.dark, x, 0.43, z);
  });
  const tone = ['#b8916a', '#8f7350', '#cdb08a'],
    body = smd.map((p) => (p.kind < 0.45 ? '#16191b' : p.kind < 0.9 ? tone[((p.kind * 50) | 0) % 3] : '#d9a21c'));
  top.add(
    instanced(
      new THREE.BoxGeometry(1, 1, 1),
      M.tin,
      smd.map((p) => ({ x: p.x, z: p.z, r: p.r, y: p.w * 0.36, sx: p.l, sy: p.w * 0.66, sz: p.w })),
    ),
    instanced(
      new THREE.BoxGeometry(1, 1, 1),
      M.tinted,
      smd.map((p) => ({ x: p.x, z: p.z, r: p.r, y: p.w * 0.38, sx: p.l * 0.62, sy: p.w * 0.76, sz: p.w * 1.06 })),
      body,
    ),
  );
  const ledM = new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }),
    ledP = [
      [-27, -11.5, '#ff5a36'],
      [-26, -11.5, '#ffb23e'],
      [-25, -11.5, '#8dffb0'],
      [26.5, -12, '#8dffb0'],
      [26.5, -13, '#ff5a36'],
      [11.8, 10.4, '#ffb23e'],
      [-9.6, 13, '#8dffb0'],
      [16.6, -11.8, '#8dffb0'],
    ];
  const leds = instanced(
    rb(0.5, 0.26, 0.32, 0.06),
    ledM,
    ledP.map(([x, z]) => ({ x, z, y: 0.15 })),
    ledP.map((l) => l[2]),
  );
  leds.castShadow = false;
  top.add(leds);
  {
    const l = [];
    for (let i = 0; i < 44; i++) {
      const x = -14 + i * 0.65;
      if (Math.abs(x - 7.5) > 0.6) l.push({ x, y: 0.02, z: 20.05 });
    }
    top.add(instanced(new THREE.BoxGeometry(0.42, 0.06, 1.7), M.gold, l));
  }

  await rest();

  // the board carries on past every edge, without its named parts
  const own = new Set([cpu, ...chips.map((q) => q.g)]);
  const parts = top.children.filter((o) => !own.has(o));
  const around = [];
  for (const [a, b] of [
    [0, -1],
    [0, 1],
    [-1, 0],
    [1, 0],
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ].slice(0, mobile ? 4 : 8)) {
    const g = new THREE.Group();
    g.position.set(a * W, 0, b * D);
    parts.forEach((o) => {
      const c = o.clone();
      c.castShadow = false;
      if (c.isInstancedMesh) {
        c.computeBoundingSphere();
        c.frustumCulled = true;
      }
      g.add(c);
    });
    world.add(g);
    if (Math.abs(a) + Math.abs(b) > 1) around.push(g);
  }

  await rest();

  // ------- contribution memory: one cell per day
  mesh(rb(HEAT.w, 0.34, HEAT.d, 0.08), M.plastic, HEAT.x, 0.18, HEAT.z);
  const first = new Date(days[0].date + 'T00:00:00Z').getUTCDay();
  const cells = days.map((d, i) => {
    const n = i + first,
      wk = (n / 7) | 0;
    return {
      x: HEAT.x + (wk - 26) * HEAT.pitch,
      z: HEAT.z + ((n % 7) - 3) * (HEAT.pitch + 0.06),
      h: d.count ? 0.28 + Math.sqrt(d.count) * 0.62 : 0.06,
      n: d.count,
      v: d.count ? clamp(0.16 + Math.log2(1 + d.count) / 6.2) : 0,
    };
  });
  const ramp = [light ? '#b9b7b0' : '#1b1d1c', '#5a1208', '#b52a0a', '#ff5a12', '#ffa630', '#fff0c0'].map((c) => new THREE.Color(c));
  const heatCol = (v) => {
    const q = v * 5,
      i = Math.min(4, q | 0);
    return ramp[i].clone().lerp(ramp[i + 1], q - i);
  };
  const heatM = std('#ffffff', 0.1, 0.42);
  const HU = { uHeat: { value: 0 } };
  heatM.onBeforeCompile = (s) => {
    s.uniforms.uHeat = HU.uHeat;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vH;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvH = position.y;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uHeat; varying float vH;')
      .replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\nfloat lum = max(vColor.r - .1, 0.); totalEmissiveRadiance += vColor.rgb * lum * lum * uHeat * (.25 + vH * vH * 1.9);',
      );
  };
  const heat = new THREE.InstancedMesh(new THREE.BoxGeometry(0.43, 1, 0.47).translate(0, 0.5, 0), heatM, cells.length);
  heat.castShadow = heat.receiveShadow = true;
  heat.frustumCulled = false;
  top.add(heat);
  const colours = cells.map((c) => heatCol(c.v)),
    glow = new Float32Array(cells.length).fill(1),
    tint = new THREE.Color();
  cells.forEach((c, i) => heat.setColorAt(i, colours[i]));
  const O = new THREE.Object3D();
  let lastRise = -1;
  const rise = (k, hov) => {
    cells.forEach((c, i) => {
      const w = clamp(k * 1.7 - (c.x - HEAT.x + 14) / 40);
      O.position.set(c.x, 0.34, c.z);
      O.scale.set(i === hov ? 1.22 : 1, 0.06 + (c.h - 0.06) * (0.16 + 0.84 * w * w * (3 - 2 * w)), i === hov ? 1.22 : 1);
      O.updateMatrix();
      heat.setMatrixAt(i, O.matrix);
    });
    heat.instanceMatrix.needsUpdate = true;
    heat.computeBoundingSphere();
  };

  // embers over the hottest days, dust in the air
  const hot = [];
  cells.forEach((c) => {
    for (let i = 0; i < Math.min(14, c.n); i++) hot.push(c);
  });
  const nE = mobile ? 120 : 320,
    eP = new Float32Array(nE * 3),
    eC = new Float32Array(nE * 3),
    eS = [];
  for (let i = 0; i < nE; i++) eS.push({ c: hot[(r() * hot.length) | 0], t: r(), s: 0.25 + r() * 0.5, q: r() * 9 });
  const eG = new THREE.BufferGeometry();
  eG.setAttribute('position', new THREE.BufferAttribute(eP, 3));
  eG.setAttribute('color', new THREE.BufferAttribute(eC, 3));
  const embers = new THREE.Points(
    eG,
    new THREE.PointsMaterial({ size: 0.13, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }),
  );
  embers.frustumCulled = false;
  top.add(embers);
  const dP = new Float32Array((mobile ? 200 : 600) * 3);
  for (let i = 0; i < dP.length; i += 3) {
    dP[i] = (r() - 0.5) * 90;
    dP[i + 1] = r() * 26 - 2;
    dP[i + 2] = (r() - 0.5) * 70;
  }
  const dG = new THREE.BufferGeometry();
  dG.setAttribute('position', new THREE.BufferAttribute(dP, 3));
  const dust = new THREE.Points(
    dG,
    new THREE.PointsMaterial({ size: 0.07, color: light ? '#6d6a62' : '#d9d6cc', transparent: true, opacity: 0.1, depthWrite: false }),
  );
  scene.add(dust);

  // ------- picture
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 2 });
  const composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, cam));
  const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), light ? 0.12 : 0.3, 0.45, 1.0);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  let K = cameras(mobile);
  const S = { ch: 0, goal: 0, power: 1, powerGoal: 1, hl: [], px: 0, py: 0, sx: 0, sy: 0, hov: -1, w: 1, h: 1, drop: 0 };
  // the days picked in the year grid: only their towers stay lit, and `pin` is the one that carries a label
  const view = { lit: null, pin: -1, dim: 0, dimGoal: 0, pan: 0, panGoal: 0, moving: false, heat: 0, aim: true };
  const ray = new THREE.Raycaster(),
    ndc = new THREE.Vector2(9, 9),
    ground = new THREE.Plane(V(0, 1, 0), 0),
    hit = V(0, 0, 0),
    P = V(0, 0, 0),
    T = V(0, 0, 0),
    tmp = V(0, 0, 0),
    tmp2 = new THREE.Vector2();
  const lv = [0, 0, 0, 0];
  const resize = () => {
    const w = canvas.clientWidth || 1,
      h = canvas.clientHeight || 1;
    if (w === S.w && h === S.h) return;
    S.w = w;
    S.h = h;
    view.narrow = w <= 900;
    K = cameras(view.narrow);
    renderer.setSize(w, h, false);
    composer.setPixelRatio(PR);
    composer.setSize(w, h);
    bloom.resolution.set(w / 2, h / 2);
  };
  const anchors = {
    cpu: V(0, 1.2, 0),
    chips: V(CHIPS[5].x, 1.2, CHIPS[5].z),
    heat: V(9, 1.2, HEAT.z),
    edge: V(3, 0.1, 20.6),
    clock: V(-4.2, 1.1, 13.2),
    power: V(30, 2.2, -8.5),
  };
  const project = (v, out) => {
    tmp.copy(v).project(cam);
    out.x = (tmp.x * 0.5 + 0.5) * S.w;
    out.y = (0.5 - tmp.y * 0.5) * S.h;
    out.on = tmp.z < 1;
    return out;
  };
  const out = {};
  Object.keys(anchors)
    .concat(['l0', 'l1', 'l2', 'l3'])
    .forEach((k) => {
      out[k] = { x: 0, y: 0, on: false };
    });
  let raf = 0,
    last = performance.now(),
    dead = false,
    visible = true,
    slow = 0.016,
    seen = 0,
    shadowKey = '',
    busyUntil = 0;
  // the tower under the ray, if it stands for a day with contributions
  const tower = () => {
    const k = view.heat > 0.6 ? (ray.intersectObject(heat)[0]?.instanceId ?? -1) : -1;
    return k >= 0 && cells[k].n ? k : -1;
  };
  const poke = () => {
    busyUntil = performance.now() + 600;
  };

  function frame(now) {
    if (dead) return;
    raf = requestAnimationFrame(frame);
    if (!visible) return;
    // 60 frames a second while something moves and 30 at rest, which leaves the graphics chip time for scrolling
    const busy = now < busyUntil || Math.abs(S.goal - S.ch) > 0.002 || U.uWave.value < 90 || view.moving;
    if (now - last < (busy ? 1000 / 60 : 1000 / 30) - 3) return;
    const real = Math.min(0.8, (now - last) / 1000),
      dt = Math.min(0.05, real);
    last = now;
    resize();
    // hold the frame rate: draw fewer pixels when the graphics chip falls behind
    if (busy && real < 0.3) {
      slow = slow * 0.95 + Math.min(real, 0.06) * 0.05;
      if (++seen > 30 && slow > 0.022 && PR > 0.75) {
        PR = Math.max(0.75, PR * 0.82);
        renderer.setPixelRatio(PR);
        S.w = 0;
        resize();
        seen = 0;
        slow = 0.016;
      } else if (seen > 90 && slow > 0.04) {
        if (bloom.enabled) bloom.enabled = false;
        else
          around.forEach((g) => {
            g.visible = false;
          });
        seen = 0;
      }
    }
    const ease = reduced ? 1 : 1 - Math.exp(-real * 5.5);
    S.ch += (S.goal - S.ch) * ease;
    S.power += (S.powerGoal - S.power) * (reduced ? 1 : 1 - Math.exp(-dt * 4));
    S.sx += (S.px - S.sx) * (reduced ? 0 : 1 - Math.exp(-dt * 3));
    S.sy += (S.py - S.sy) * (reduced ? 0 : 1 - Math.exp(-dt * 3));
    if (!reduced) {
      U.uTime.value += dt;
      if (U.uWave.value < 90) U.uWave.value += dt * (9 + U.uWave.value * 0.7);
    }
    const c = clamp(S.ch, 0, stops.length - 1),
      i = Math.min(stops.length - 2, c | 0),
      f = smooth(0.14, 0.86, c - i),
      a = K[stops[i]],
      b = K[stops[i + 1]];
    P.lerpVectors(a.p, b.p, f);
    T.lerpVectors(a.t, b.t, f);
    P.y += Math.sin(f * Math.PI) * 4;
    const quick = reduced ? 1 : 1 - Math.exp(-real * 9);
    view.dim += (view.dimGoal - view.dim) * quick;
    view.pan += (view.panGoal - view.pan) * ease;
    P.x += view.pan * view.heat;
    T.x += view.pan * view.heat;
    const time = U.uTime.value,
      dist = P.distanceTo(T);
    tmp.crossVectors(tmp.subVectors(T, P), cam.up).normalize();
    P.addScaledVector(tmp, (S.sx * 0.09 + (reduced ? 0 : Math.sin(time * 0.23) * 0.018)) * dist);
    P.y += (-S.sy * 0.05 + (reduced ? 0 : Math.sin(time * 0.31) * 0.01)) * dist;
    cam.position.copy(P);
    cam.lookAt(T);
    cam.fov = mix(a.fov, b.fov, f);
    cam.aspect = S.w / S.h;
    cam.setViewOffset(S.w, S.h, -mix(a.sx, b.sx, f) * S.w, mix(a.sy, b.sy, f) * S.h, S.w, S.h);

    // the processor opens for the stack chapter
    const ex = smooth(0.3, 0.92, c) * (1 - smooth(1.12, 1.7, c)),
      ey = ex * ex * (3 - 2 * ex);
    cpuLid.position.set(ey * 2.2, ey * 2.6, -ey * 7.2);
    cpuLid.rotation.set(ey * 0.85, 0, -ey * 0.1);
    cpuGlow.intensity = ey * 12 * S.power;
    quads.forEach((m, k) => {
      lv[k] += ((S.hl.includes(k) ? 1 : S.hl.length ? -0.75 : 0) - lv[k]) * ease;
      m.emissiveIntensity = ey * (0.75 + lv[k] * 0.75) * S.power;
    });

    // chips open as the camera arrives
    chips.forEach((q, k) => {
      const stop = stops.indexOf(k + 2);
      const o = stop < 0 ? 0 : smooth(0.62, 0.1, Math.abs(c - stop));
      q.open = o;
      const e = o * o * (3 - 2 * o);
      q.lid.position.set(q.side * e * q.s * 0.36, 0.53 + e * 2.3, -e * q.s * 0.82);
      q.lid.rotation.set(e * 0.95, 0, -q.side * e * 0.16);
      if (q.dm) q.dm.emissiveIntensity = e * 0.95 * S.power;
      q.glow.intensity = e * 15 * S.power;
      U.uAct.value[k] = e;
    });
    const heatEnd = stops.includes(11) ? heatStop + 1 : heatStop;
    const hk = heatStop < 0 ? 0 : smooth(heatStop - 0.8, heatStop - 0.05, c) * (1 - smooth(heatEnd + 0.1, heatEnd + 0.8, c)),
      hv = Math.max(0.12, hk);
    U.uAct.value[6] = hk;
    HU.uHeat.value = (0.75 + hk * 1.6) * S.power;
    view.heat = hk;
    const up = S.hov >= 0 ? S.hov : view.pin,
      dark = view.dim * hk;
    if (Math.abs(hv - lastRise) > 0.001 || up !== S.lastUp) {
      rise(hv, up);
      lastRise = hv;
      S.lastUp = up;
    }
    if (view.moving) {
      view.moving = false;
      cells.forEach((c, i) => {
        const goal = !view.lit || view.lit.has(i) ? 1 : 1 - 0.86 * view.dimGoal;
        if (Math.abs(goal - glow[i]) > 0.005) {
          glow[i] += (goal - glow[i]) * quick;
          view.moving = true;
        } else glow[i] = goal;
        heat.setColorAt(i, tint.copy(colours[i]).multiplyScalar(glow[i]));
      });
      heat.instanceColor.needsUpdate = true;
    }
    embers.material.opacity = (0.15 + hk * 0.85) * S.power * (1 - dark);
    if (!reduced) {
      for (let k = 0; k < nE; k++) {
        const e = eS[k];
        e.t += dt * e.s;
        if (e.t > 1) {
          e.t = 0;
          e.c = hot[(Math.random() * hot.length) | 0];
        }
        const y = 0.4 + e.c.h * hv + e.t * (1 + e.c.v * 3.4);
        eP[k * 3] = e.c.x + Math.sin(e.q + e.t * 5) * 0.2 * e.t;
        eP[k * 3 + 1] = y;
        eP[k * 3 + 2] = e.c.z + Math.cos(e.q * 2 + e.t * 4) * 0.2 * e.t;
        const v = (1 - e.t) * (0.5 + e.c.v);
        eC[k * 3] = v * 2;
        eC[k * 3 + 1] = v * v * 0.95;
        eC[k * 3 + 2] = v * v * v * 0.35;
      }
      eG.attributes.position.needsUpdate = eG.attributes.color.needsUpdate = true;
      dust.rotation.y = time * 0.008;
    } else embers.visible = false;

    U.uPower.value = S.power * (light ? 0.8 : 1);
    ledM.color.setScalar(0.06 + S.power * (1.5 + (reduced ? 0 : Math.sin(time * 3) * 0.3)));
    key.intensity = (1.3 + S.power * 1.6) * (1 - dark * 0.6);
    rim.intensity = (0.4 + S.power * 0.9) * (1 - dark * 0.6);
    scene.environmentIntensity = (0.32 + S.power * 0.43) * (1 - dark * 0.6);
    if (U.uShock.value.w > 0.01) {
      U.uShock.value.z += dt * 17;
      U.uShock.value.w *= Math.exp(-dt * 1.5);
    }
    if (ndc.x < 5) {
      cam.updateProjectionMatrix();
      cam.updateMatrixWorld();
      ray.setFromCamera(ndc, cam);
      if (ray.ray.intersectPlane(ground, hit)) {
        U.uPtr.value.lerp(hit, reduced ? 1 : 0.2);
        probe.position.set(U.uPtr.value.x, 2.6, U.uPtr.value.z);
        probe.intensity = 16 * S.power;
      }
      S.hov = view.aim && c < heatStop + 0.5 ? tower() : -1;
    } else {
      probe.intensity = 0;
      S.hov = -1;
    }
    const sk = ((ex * 200) | 0) + '|' + chips.map((q) => (q.open * 60) | 0).join() + '|' + ((hv * 60) | 0);
    if (sk !== shadowKey) {
      renderer.shadowMap.needsUpdate = true;
      shadowKey = sk;
    }
    composer.render();
    cam.updateMatrixWorld();
    for (const k in anchors) project(anchors[k], out[k]);
    [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ].forEach(([a, b], k) => project(V(a * 1.34 - 0.9, 0.8, b * 1.34), out['l' + k]));
    const day = up >= 0 && cells[up].n && hk > 0.6 ? up : -1;
    if (day >= 0) {
      const q = cells[day];
      project(V(q.x, 0.4 + q.h * hv, q.z), out.day || (out.day = {}));
    }
    opt.onFrame && opt.onFrame({ ch: c, out, hover: S.hov, day, explode: ex, heat: hk, time, power: S.power });
  }
  rise(0.12, -1);
  resize();

  // ------- hand everything to the graphics chip before the first frame, which would otherwise stop the page to wait for it
  const pictures = new Set([art.sig]);
  scene.traverse((o) => {
    for (const m of [o.material].flat()) for (const k of ['map', 'bumpMap', 'roughnessMap', 'emissiveMap']) if (m?.[k]) pictures.add(m[k]);
  });
  for (const p of pictures) {
    await rest();
    renderer.initTexture(p);
  }
  await rest();
  const glowing = new THREE.Scene(),
    pane = new THREE.PlaneGeometry(2, 2);
  for (const m of [bloom.materialHighPassFilter, ...bloom.separableBlurMaterials, bloom.compositeMaterial, bloom.blendMaterial]) glowing.add(new THREE.Mesh(pane, m));
  renderer.setRenderTarget(composer.readBuffer);
  const compiled = [renderer.compileAsync(scene, cam), renderer.compileAsync(glowing, cam)];
  renderer.setRenderTarget(null);
  await Promise.all(compiled);
  await rest();

  return {
    /** Draws the first frame at once, and keeps drawing. */
    start() {
      last = performance.now() - 1000 / 30;
      frame(performance.now());
    },
    setChapter(v, jump) {
      if (v !== S.goal) poke();
      S.goal = v;
      if (jump) S.ch = v;
    },
    setPower(v) {
      S.powerGoal = v ? 1 : 0;
      if (v && !reduced) U.uWave.value = 0;
    },
    highlight(quarters) {
      poke();
      S.hl = quarters;
    },
    focusDays(list, pin = -1) {
      poke();
      view.lit = list && new Set(list);
      view.pin = pin;
      view.dimGoal = !list ? 0 : list.length > 1 ? 1 : 0.8;
      view.moving = true;
      // on a phone the board is wider than the screen, so slide along to the picked days
      const last = list?.findLast((i) => cells[i].n) ?? -1,
        x = last < 0 ? 0 : cells[last].x;
      view.panGoal = view.narrow ? x - clamp(x, -5, 5) : 0;
    },
    dayAt(x, y) {
      ray.setFromCamera(tmp2.set((x / S.w) * 2 - 1, 1 - (y / S.h) * 2), cam);
      return tower();
    },
    pointer(x, y, aim = true) {
      poke();
      view.aim = aim;
      S.px = (x / S.w) * 2 - 1;
      S.py = (y / S.h) * 2 - 1;
      ndc.set(S.px, -S.py);
    },
    leave() {
      poke();
      ndc.set(9, 9);
      S.px = S.py = 0;
    },
    shock() {
      busyUntil = performance.now() + 2500;
      if (ndc.x < 5) U.uShock.value.set(U.uPtr.value.x, U.uPtr.value.z, 0, 1);
    },
    show(v) {
      visible = v;
      last = performance.now();
    },
    dispose() {
      dead = true;
      cancelAnimationFrame(raf);
      composer.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
