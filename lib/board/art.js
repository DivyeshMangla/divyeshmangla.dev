import { W, D, Router, rng, canvas, tex } from './util.js';

const FONT = '"Chakra Petch", sans-serif';

// All board surface maps are painted from one set of routed nets.
export function paintBoard({ nets, fills, vias, pads, silk, labels, ppu, light }) {
  const w = W * ppu,
    h = D * ppu;
  const X = (x) => (x + W / 2) * ppu,
    Z = (z) => (z + D / 2) * ppu;
  const [ca, a] = canvas(w, h, light ? '#d6d4cd' : '#131514'),
    [cm, m] = canvas(w, h, 'rgb(0,214,0)');
  const [cb, b] = canvas(w, h, '#606060'),
    [cs, s] = canvas(w, h, '#000');
  const r = rng(5);
  // copper pours: faint hatched regions under the mask
  a.save();
  for (let k = 0; k < 26; k++) {
    const x = r() * w,
      y = r() * h,
      u = (4 + r() * 9) * ppu,
      v = (3 + r() * 6) * ppu;
    a.fillStyle = k % 2 ? (light ? 'rgba(255,255,255,.30)' : 'rgba(40,43,42,.35)') : light ? 'rgba(170,167,158,.22)' : 'rgba(6,7,7,.30)';
    a.beginPath();
    const c = 1.2 * ppu;
    a.moveTo(x + c, y);
    a.lineTo(x + u, y);
    a.lineTo(x + u, y + v - c);
    a.lineTo(x + u - c, y + v);
    a.lineTo(x, y + v);
    a.lineTo(x, y + c);
    a.fill();
  }
  a.strokeStyle = 'rgba(70,74,72,.10)';
  a.lineWidth = 1;
  for (let k = -h; k < w; k += ppu * 0.32) {
    a.beginPath();
    a.moveTo(k, 0);
    a.lineTo(k + h, h);
    a.stroke();
  }
  a.restore();
  {
    const n = document.createElement('canvas');
    n.width = n.height = 256;
    const y = n.getContext('2d'),
      d = y.createImageData(256, 256);
    for (let i = 0; i < d.data.length; i += 4) {
      const v = r() * 255;
      d.data[i] = d.data[i + 1] = d.data[i + 2] = v;
      d.data[i + 3] = 26;
    }
    y.putImageData(d, 0, 0);
    for (const [x, o] of [
      [a, 0.35],
      [b, 1],
    ]) {
      x.save();
      x.globalAlpha = o;
      x.fillStyle = x.createPattern(n, 'repeat');
      x.fillRect(0, 0, w, h);
      x.restore();
    }
  }
  for (const x of [a, m, b, s]) {
    x.lineCap = 'round';
    x.lineJoin = 'round';
  }
  const line = (ctx, p, lw, st) => {
    ctx.strokeStyle = st;
    ctx.lineWidth = lw;
    ctx.beginPath();
    p.forEach(([x, z], i) => (i ? ctx.lineTo(X(x), Z(z)) : ctx.moveTo(X(x), Z(z))));
    ctx.stroke();
  };
  const signal = (p, lw, g) => {
    let L = 0;
    const seg = [];
    for (let i = 1; i < p.length; i++) {
      const l = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
      seg.push(l);
      L += l;
    }
    let run = 0;
    s.lineWidth = lw;
    seg.forEach((l, i) => {
      const n = Math.max(1, Math.ceil(l / 0.4));
      for (let k = 0; k < n; k++) {
        const u = k / n,
          v = (k + 1) / n,
          t = (run + (l * (u + v)) / 2) / L;
        s.strokeStyle = `rgb(${Math.round(t * 250)},${g},255)`;
        s.beginPath();
        s.moveTo(X(p[i][0] + (p[i + 1][0] - p[i][0]) * u), Z(p[i][1] + (p[i + 1][1] - p[i][1]) * u));
        s.lineTo(X(p[i][0] + (p[i + 1][0] - p[i][0]) * v), Z(p[i][1] + (p[i + 1][1] - p[i][1]) * v));
        s.stroke();
      }
      run += l;
    });
  };
  for (const p of fills) {
    const lw = 0.1 * ppu;
    line(a, p, lw * 1.9, light ? '#bab7ae' : '#0b0c0c');
    line(a, p, lw, light ? '#e3e1da' : '#303432');
    line(b, p, lw * 1.2, '#b4b4b4');
    signal(p, lw, 128 + ((r() * 126) | 0));
  }
  for (const n of nets) {
    const lw = 0.12 * ppu;
    line(a, n.p, lw * 1.9, light ? '#bab7ae' : '#0b0c0c');
    line(a, n.p, lw, light ? '#eceae4' : '#3d413f');
    line(b, n.p, lw * 1.2, '#c4c4c4');
    signal(n.p, lw, (n.g + 1) * 16);
  }
  const pad = (x, z, u, v, rot = 0, col = '#d9a441') => {
    for (const [ctx, c, g] of [
      [a, light ? '#b3b0a7' : '#080909', 1.25],
      [a, col, 1],
      [m, 'rgb(0,66,255)', 1],
      [b, '#d8d8d8', 1],
      [s, '#000', 1],
    ]) {
      ctx.save();
      ctx.translate(X(x), Z(z));
      ctx.rotate(-rot);
      ctx.fillStyle = c;
      ctx.fillRect((-u * ppu * g) / 2, (-v * ppu * g) / 2, u * ppu * g, v * ppu * g);
      ctx.restore();
    }
  };
  pads.forEach((p) => pad(p.x, p.z, p.w, p.d, p.r || 0));
  for (const [x, z, q = 0.15] of vias) {
    for (const [ctx, c, g] of [
      [a, '#d9a441', 1],
      [m, 'rgb(0,70,255)', 1],
      [b, '#d0d0d0', 1],
      [s, '#000', 1],
      [a, '#010705', 0.5],
      [b, '#000', 0.5],
      [m, 'rgb(0,200,0)', 0.5],
    ]) {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(X(x), Z(z), q * ppu * g, 0, 7);
      ctx.fill();
    }
  }
  // silkscreen
  const ink = light ? '#1d1e1d' : '#e4e3dc';
  a.strokeStyle = b.strokeStyle = m.strokeStyle = ink;
  a.lineWidth = 0.055 * ppu;
  for (const q of silk) {
    a.strokeStyle = ink;
    a.lineWidth = (q.t || 0.055) * ppu;
    a.beginPath();
    if (q.circle) a.arc(X(q.x), Z(q.z), q.circle * ppu, 0, 7);
    else a.rect(X(q.x - q.w / 2), Z(q.z - q.d / 2), q.w * ppu, q.d * ppu);
    a.stroke();
  }
  for (const l of labels) {
    a.save();
    a.translate(X(l.x), Z(l.z));
    a.rotate(l.r || 0);
    a.fillStyle = l.c || ink;
    a.textAlign = l.align || 'center';
    a.textBaseline = 'middle';
    a.font = `${l.w || 600} ${l.s * ppu}px ${FONT}`;
    a.fillText(l.text, 0, 0);
    a.restore();
  }
  return {
    map: tex(ca),
    orm: tex(cm, false),
    bump: tex(cb, false),
    sig: (() => {
      const t = tex(cs, false, 4);
      t.generateMipmaps = false;
      t.minFilter = 1006;
      return t;
    })(),
  };
}

export function copperLayer(seed, plane) {
  const P = 24,
    w = W * P,
    h = D * P,
    R = new Router(seed),
    r = rng(seed + 9);
  const [c, x] = canvas(w, h, plane ? '#fff' : '#000');
  x.lineCap = x.lineJoin = 'round';
  const X = (v) => (v + W / 2) * P,
    Z = (v) => (v + D / 2) * P;
  if (plane) {
    x.strokeStyle = '#000';
    x.lineWidth = 7;
    [
      [
        [-30, -6],
        [-12, -6],
        [-4, 2],
        [-4, 20],
      ],
      [
        [8, -20],
        [8, -8],
        [18, 2],
        [31, 2],
      ],
      [
        [-30, 12],
        [-18, 12],
        [-10, 20],
      ],
    ].forEach((p) => {
      x.beginPath();
      p.forEach(([a, b], i) => (i ? x.lineTo(X(a), Z(b)) : x.moveTo(X(a), Z(b))));
      x.stroke();
    });
    x.fillStyle = '#000';
    for (let k = 0; k < 900; k++) {
      x.beginPath();
      x.arc(r() * w, r() * h, 3 + r() * 6, 0, 7);
      x.fill();
    }
  } else {
    x.strokeStyle = '#fff';
    R.fill(5200, 10).forEach((p, i) => {
      x.lineWidth = i % 9 ? 3 : 8;
      x.beginPath();
      p.forEach(([a, b], k) => (k ? x.lineTo(X(a), Z(b)) : x.moveTo(X(a), Z(b))));
      x.stroke();
      x.fillStyle = '#fff';
      [p[0], p[p.length - 1]].forEach(([a, b]) => {
        x.beginPath();
        x.arc(X(a), Z(b), 5, 0, 7);
        x.fill();
      });
    });
  }
  return tex(c, false, 4);
}

// a top view of silicon: floorplan blocks, each with its own fine structure
export function dieArt(seed, hues) {
  const S = 768,
    r = rng(seed * 77 + 3),
    [c, x] = canvas(S, S, '#0a0d14');
  const blocks = [];
  const split = (a, b, w, h, d) => {
    if (d <= 0 || (w < 120 && h < 120) || (d < 3 && r() < 0.16)) {
      blocks.push([a, b, w, h]);
      return;
    }
    const k = 0.3 + r() * 0.4;
    if (w > h) {
      split(a, b, w * k, h, d - 1);
      split(a + w * k, b, w * (1 - k), h, d - 1);
    } else {
      split(a, b, w, h * k, d - 1);
      split(a, b + h * k, w, h * (1 - k), d - 1);
    }
  };
  split(34, 34, S - 68, S - 68, 5);
  blocks.forEach(([a, b, w, h], n) => {
    const hue = hues[n % hues.length] + (r() - 0.5) * 24,
      kind = (r() * 5) | 0;
    a += 3;
    b += 3;
    w -= 6;
    h -= 6;
    const g = x.createLinearGradient(a, b, a + w, b + h);
    g.addColorStop(0, `hsl(${hue},52%,24%)`);
    g.addColorStop(1, `hsl(${hue + 34},58%,13%)`);
    x.fillStyle = g;
    x.fillRect(a, b, w, h);
    x.save();
    x.beginPath();
    x.rect(a, b, w, h);
    x.clip();
    x.strokeStyle = `hsla(${hue + 14},85%,68%,.5)`;
    x.fillStyle = `hsla(${hue + 20},90%,72%,.55)`;
    x.lineWidth = 1;
    if (kind === 0)
      for (let i = a; i < a + w; i += 4) {
        x.beginPath();
        x.moveTo(i, b);
        x.lineTo(i, b + h);
        x.stroke();
      }
    if (kind === 1) for (let i = a + 2; i < a + w; i += 11) for (let j = b + 2; j < b + h; j += 7) x.fillRect(i, j, 8, 4);
    if (kind === 2) for (let i = 0; i < (w * h) / 26; i++) x.fillRect(a + r() * w, b + r() * h, 1 + r() * 7, 1.4);
    if (kind === 3)
      for (let j = b; j < b + h; j += 5) {
        x.globalAlpha = 0.3 + r() * 0.7;
        x.fillRect(a, j, w, 2);
      }
    if (kind === 4)
      for (let i = a; i < a + w; i += 24)
        for (let j = b; j < b + h; j += 24) {
          x.strokeRect(i + 3, j + 3, 17, 17);
          x.fillRect(i + 8, j + 8, 7, 7);
        }
    x.restore();
  });
  x.strokeStyle = 'rgba(255,214,130,.55)';
  x.lineWidth = 2;
  for (let k = 0; k < 9; k++) {
    const p = 40 + r() * (S - 80);
    x.beginPath();
    if (k % 2) {
      x.moveTo(p, 30);
      x.lineTo(p, S - 30);
    } else {
      x.moveTo(30, p);
      x.lineTo(S - 30, p);
    }
    x.stroke();
  }
  x.fillStyle = '#f0c96f';
  for (let k = 0; k < 24; k++) {
    const p = 34 + k * 29.6;
    x.fillRect(p, 8, 17, 17);
    x.fillRect(p, S - 25, 17, 17);
    x.fillRect(8, p, 17, 17);
    x.fillRect(S - 25, p, 17, 17);
  }
  return tex(c);
}

export function markText(lines, o = {}) {
  const S = 512,
    [c, x] = canvas(S, S, o.bg || '#1b1d1f'),
    r = rng((o.seed || 1) * 31);
  for (let k = 0; k < 9000; k++) {
    x.fillStyle = `rgba(255,255,255,${r() * 0.035})`;
    x.fillRect(r() * S, r() * S, 2, 2);
  }
  if (o.dot !== false) {
    x.fillStyle = 'rgba(0,0,0,.55)';
    x.beginPath();
    x.arc(58, 58, 20, 0, 7);
    x.fill();
  }
  x.fillStyle = o.ink || '#aeb9bc';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  lines.forEach(([t, s, y]) => {
    let q = s;
    do {
      x.font = `600 ${q}px ${FONT}`;
      q -= 2;
    } while (x.measureText(t).width > S * 0.84 && q > 12);
    x.fillText(t, S / 2, y);
  });
  return tex(c);
}

/** The top of the processor's lid: grained nickel, engraved from the left like the real thing. */
export function lidArt(big, small) {
  const S = 1024,
    left = S * 0.19,
    [c, x] = canvas(S, S, '#dcdbd7'),
    r = rng(97);
  const G = 256,
    [grain, y] = canvas(G, G);
  for (let k = 0; k < 2600; k++) {
    y.fillStyle = r() < 0.5 ? `rgba(255,255,255,${r() * 0.16})` : `rgba(60,54,44,${r() * 0.12})`;
    y.fillRect(r() * G, r() * G, 2.5, 2.5);
  }
  x.fillStyle = x.createPattern(grain, 'repeat');
  x.fillRect(0, 0, S, S);
  x.strokeStyle = 'rgba(60,54,44,.45)';
  x.lineWidth = 3;
  x.beginPath();
  x.arc(S * 0.085, S * 0.085, 11, 0, 7);
  x.stroke();
  x.textBaseline = 'alphabetic';
  // both lines are set to the same width, so they read as one mark
  const line = (text, style, width, y, ink) => {
    x.font = `${style} 100px ${FONT}`;
    const size = (100 * width) / x.measureText(text).width;
    x.font = `${style} ${size}px ${FONT}`;
    x.fillStyle = ink;
    x.fillText(text, left, y);
  };
  line(big, '700', S * 0.47, S * 0.52, '#3a3a38');
  line(small, 'italic 700', S * 0.62, S * 0.68, '#1d1d1b');
  return tex(c);
}
