import * as THREE from 'three';

export const W = 64,
  D = 42;
export const GX = 256,
  GZ = 168; // routing grid, 4 cells per unit

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const toCell = (x, z) => [Math.round((x + W / 2) * 4), Math.round((z + D / 2) * 4)];
export const toWorld = (i, j) => [i / 4 - W / 2, j / 4 - D / 2];

const DIRS = [
  [1, 0],
  [1, 1],
  [0, 1],
  [-1, 1],
  [-1, 0],
  [-1, -1],
  [0, -1],
  [1, -1],
];

export class Router {
  constructor(seed) {
    this.occ = new Uint8Array(GX * GZ);
    this.r = rng(seed);
    this.g = new Float32Array(GX * GZ);
    this.from = new Int32Array(GX * GZ);
    this.dir = new Int8Array(GX * GZ);
    this.keys = new Float64Array(480001);
    this.ids = new Int32Array(480001);
    this.seen = new Uint8Array(GX * GZ);
    for (let i = 0; i < GX; i++) for (let j = 0; j < GZ; j++) if (i < 4 || j < 4 || i > GX - 5 || j > GZ - 5) this.occ[j * GX + i] = 1;
  }
  block(x, z, w, d, v = 1) {
    const [a, b] = toCell(x - w / 2, z - d / 2),
      [c, e] = toCell(x + w / 2, z + d / 2);
    for (let i = Math.max(0, a); i <= Math.min(GX - 1, c); i++) for (let j = Math.max(0, b); j <= Math.min(GZ - 1, e); j++) this.occ[j * GX + i] = v;
  }
  free(x, z, w, d) {
    const [a, b] = toCell(x - w / 2, z - d / 2),
      [c, e] = toCell(x + w / 2, z + d / 2);
    if (a < 4 || b < 4 || c > GX - 5 || e > GZ - 5) return false;
    for (let i = a; i <= c; i++) for (let j = b; j <= e; j++) if (this.occ[j * GX + i]) return false;
    return true;
  }
  // whether two cells can be joined at all: spread out from both at once, until they meet or one is walled in
  meet(s, e) {
    const { occ, seen } = this,
      edge = [[s], [e]],
      at = [0, 0];
    seen.fill(0);
    seen[s] = 1;
    seen[e] = 2;
    for (let k = 0; ; k ^= 1) {
      if (at[k] >= edge[k].length) return false;
      const c = edge[k][at[k]++],
        ci = c % GX,
        cj = (c / GX) | 0;
      for (let d = 0; d < 8; d++) {
        const i = ci + DIRS[d][0],
          j = cj + DIRS[d][1],
          q = j * GX + i;
        if (i < 2 || j < 2 || i > GX - 3 || j > GZ - 3 || seen[q] === k + 1) continue;
        if (d & 1 && occ[cj * GX + i] && occ[j * GX + ci]) continue;
        if (seen[q]) return true;
        if (occ[q]) continue;
        seen[q] = k + 1;
        edge[k].push(q);
      }
    }
  }
  // A* over the grid with a turn penalty, so nets bundle into 45 degree buses
  route(x0, z0, x1, z1) {
    const [si, sj] = toCell(x0, z0),
      [ei, ej] = toCell(x1, z1);
    const s = sj * GX + si,
      e = ej * GX + ei,
      { occ, g, from, dir, keys, ids } = this;
    if (s === e || !this.meet(s, e)) return null;
    g.fill(1e9);
    from.fill(-1);
    const h = (i, j) => {
      const a = Math.abs(i - ei),
        b = Math.abs(j - ej);
      return Math.max(a, b) + 0.414 * Math.min(a, b);
    };
    // a binary heap in two flat arrays: the estimate, and the cell it belongs to
    let size = 0;
    const push = (key, id) => {
      let k = size++;
      while (k) {
        const p = (k - 1) >> 1;
        if (keys[p] <= key) break;
        keys[k] = keys[p];
        ids[k] = ids[p];
        k = p;
      }
      keys[k] = key;
      ids[k] = id;
    };
    const pop = () => {
      const top = ids[0],
        key = keys[--size],
        id = ids[size];
      let k = 0;
      for (;;) {
        let l = 2 * k + 1;
        if (l >= size) break;
        if (l + 1 < size && keys[l + 1] < keys[l]) l++;
        if (key <= keys[l]) break;
        keys[k] = keys[l];
        ids[k] = ids[l];
        k = l;
      }
      keys[k] = key;
      ids[k] = id;
      return top;
    };
    push(h(si, sj), s);
    g[s] = 0;
    dir[s] = -1;
    let n = 0;
    while (size && n++ < 60000) {
      const c = pop();
      if (c === e) break;
      const ci = c % GX,
        cj = (c / GX) | 0;
      for (let d = 0; d < 8; d++) {
        const i = ci + DIRS[d][0],
          j = cj + DIRS[d][1];
        if (i < 2 || j < 2 || i > GX - 3 || j > GZ - 3) continue;
        const q = j * GX + i;
        if (occ[q] && q !== e) continue;
        if (d & 1 && occ[cj * GX + i] && occ[j * GX + ci]) continue;
        const turn = dir[c] < 0 || dir[c] === d ? 0 : 1.2;
        const cost = g[c] + (d & 1 ? 1.414 : 1) + turn;
        if (cost < g[q]) {
          g[q] = cost;
          from[q] = c;
          dir[q] = d;
          push(cost + h(i, j), q);
        }
      }
    }
    if (from[e] < 0) return null;
    const cells = [];
    let c = e;
    while (c >= 0) {
      cells.push(c);
      if (c === s) break;
      c = from[c];
    }
    cells.reverse().forEach((q) => {
      occ[q] = 1;
    });
    return this.simplify(cells.map((q) => [q % GX, (q / GX) | 0]));
  }
  simplify(p) {
    const o = [p[0]];
    for (let k = 1; k < p.length - 1; k++) {
      const a = p[k - 1],
        b = p[k],
        c = p[k + 1];
      if (b[0] - a[0] !== c[0] - b[0] || b[1] - a[1] !== c[1] - b[1]) o.push(b);
    }
    o.push(p[p.length - 1]);
    return o.map(([i, j]) => toWorld(i, j));
  }
  // random octilinear walks fill what is left, the way a dense board looks
  fill(tries, minLen = 6) {
    const out = [],
      { occ, r } = this;
    for (let k = 0; k < tries; k++) {
      let i = 4 + ((r() * (GX - 8)) | 0),
        j = 4 + ((r() * (GZ - 8)) | 0);
      if (occ[j * GX + i]) continue;
      let d = (r() * 8) | 0;
      const cells = [[i, j]],
        mine = new Set([j * GX + i]);
      for (let seg = 0; seg < 7; seg++) {
        let len = 4 + ((r() * 26) | 0),
          stop = false;
        while (len--) {
          const a = i + DIRS[d][0],
            b = j + DIRS[d][1],
            q = b * GX + a;
          if (a < 4 || b < 4 || a > GX - 5 || b > GZ - 5 || occ[q] || mine.has(q)) {
            stop = true;
            break;
          }
          if (d & 1 && occ[j * GX + a] && occ[b * GX + i]) {
            stop = true;
            break;
          }
          i = a;
          j = b;
          cells.push([i, j]);
          mine.add(q);
        }
        d = (d + (r() < 0.5 ? 1 : 7)) & 7;
        if (stop && r() < 0.5) break;
      }
      if (cells.length < minLen) continue;
      cells.forEach(([a, b]) => {
        occ[b * GX + a] = 1;
      });
      out.push(this.simplify(cells));
    }
    return out;
  }
}

/** Lets the page handle clicks, scrolling and drawing before the work goes on. */
export const breather = () =>
  new Promise((done) => {
    const c = new MessageChannel();
    c.port1.onmessage = () => {
      c.port1.close();
      done();
    };
    c.port2.postMessage(0);
  });

export function canvas(w, h, fill) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const x = c.getContext('2d');
  if (fill) {
    x.fillStyle = fill;
    x.fillRect(0, 0, w, h);
  }
  return [c, x];
}
export function tex(c, srgb = true, aniso = 8) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = aniso;
  return t;
}
export function instanced(geo, mat, list, colors) {
  const m = new THREE.InstancedMesh(geo, mat, list.length),
    o = new THREE.Object3D(),
    c = new THREE.Color();
  list.forEach((p, i) => {
    o.position.set(p.x, p.y || 0, p.z);
    o.rotation.set(p.rx || 0, p.r || 0, p.rz || 0);
    o.scale.set(p.sx ?? 1, p.sy ?? 1, p.sz ?? 1);
    o.updateMatrix();
    m.setMatrixAt(i, o.matrix);
    if (colors) m.setColorAt(i, c.set(colors[i]));
  });
  m.castShadow = m.receiveShadow = true;
  m.frustumCulled = false;
  return m;
}
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const mix = (a, b, t) => a + (b - a) * t;
