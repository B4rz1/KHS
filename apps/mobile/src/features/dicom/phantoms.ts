/**
 * Demo scans for the KHS image viewer, drawn from simple mathematical models of the body
 * (like the Shepp-Logan phantom used to test scanners). They are never a real patient and
 * nothing is downloaded: every pixel is worked out here, on the device.
 */
import { cached, type Series, type Study, type WindowPreset } from './types';

/* ---------- Helpers ---------- */

/** Repeatable noise in -1..1 for a pixel position. */
function hash(x: number, y: number, z: number) {
  let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1442695041);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  n ^= n >>> 16;
  return ((n & 0xffff) / 32768) - 1;
}
/** Roughly bell-shaped noise. */
const gauss = (x: number, y: number, z: number) => (hash(x, y, z) + hash(x + 7919, y + 104729, z + 31)) * 0.7;

/** Smooth noise (value noise with a few octaves): gives tissue a natural, uneven texture. */
function vnoise(x: number, y: number, z: number) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const xf = x - xi, yf = y - yi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
  const l = (a: number, b: number, t: number) => a + (b - a) * t;
  const h = (dx: number, dy: number, dz: number) => hash(xi + dx, yi + dy, zi + dz);
  return l(l(l(h(0, 0, 0), h(1, 0, 0), u), l(h(0, 1, 0), h(1, 1, 0), u), v), l(l(h(0, 0, 1), h(1, 0, 1), u), l(h(0, 1, 1), h(1, 1, 1), u), v), w);
}
function fbm(x: number, y: number, z: number) {
  return vnoise(x, y, z) * 0.55 + vnoise(x * 2.1 + 17, y * 2.1, z * 2.1) * 0.3 + vnoise(x * 4.3, y * 4.3 + 9, z * 4.3) * 0.15;
}

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Soft edges, like a real scanner (a 1-2-1 blur across and down). */
function soften(a: Float32Array, w: number, h: number) {
  const t = new Float32Array(a.length);
  for (let y = 0; y < h; y++) {
    const r = y * w;
    for (let x = 0; x < w; x++) {
      const l = a[r + Math.max(0, x - 1)]!, c = a[r + x]!, rr = a[r + Math.min(w - 1, x + 1)]!;
      t[r + x] = (l + 2 * c + rr) * 0.25;
    }
  }
  for (let y = 0; y < h; y++) {
    const u = Math.max(0, y - 1) * w, d = Math.min(h - 1, y + 1) * w, r = y * w;
    for (let x = 0; x < w; x++) a[r + x] = (t[u + x]! + 2 * t[r + x]! + t[d + x]!) * 0.25;
  }
  return a;
}

const ell = (x: number, y: number, z: number, cx: number, cy: number, cz: number, a: number, b: number, c: number) => {
  const dx = (x - cx) / a, dy = (y - cy) / b, dz = (z - cz) / c;
  return dx * dx + dy * dy + dz * dz;
};
const frac = (v: number) => v - Math.floor(v);

/** Render one plane of a 3D model. `pt` maps pixel (u, v) to model (x, y, z). */
function plane(cols: number, rows: number, f: (x: number, y: number, z: number) => number, pt: (u: number, v: number) => [number, number, number], noise: (u: number, v: number, val: number) => number) {
  const out = new Float32Array(cols * rows);
  for (let v = 0; v < rows; v++) {
    for (let u = 0; u < cols; u++) {
      const [x, y, z] = pt(u, v);
      const val = f(x, y, z);
      out[v * cols + u] = val;
    }
  }
  soften(out, cols, rows);
  for (let v = 0; v < rows; v++) for (let u = 0; u < cols; u++) out[v * cols + u] += noise(u, v, out[v * cols + u]!);
  return out;
}

/* ---------- Head (CT and MRI) ---------- */

const enum T { AIR, SKIN, FAT, BONE, DIPLOE, GM, WM, CSF, FALX, EYE, LENS, MUSCLE, SINUS, DENSE }

function headTissue(x: number, y: number, z: number): T {
  const zc = 0.05;
  // Eyes and orbits sit in front of the skull.
  if (z < -0.25 && z > -0.62) {
    for (const sx of [-0.27, 0.27]) {
      if (ell(x, y, z, sx, -0.67, -0.43, 0.12, 0.12, 0.12) <= 1) return ell(x, y, z, sx, -0.775, -0.43, 0.05, 0.02, 0.04) <= 1 ? T.LENS : T.EYE;
      if (ell(x, y, z, sx, -0.6, -0.43, 0.19, 0.2, 0.16) <= 1) return ell(x, y, z, sx * 1.25, -0.52, -0.43, 0.09, 0.12, 0.09) <= 1 ? T.MUSCLE : T.FAT;
    }
  }
  const s = ell(x, y, z, 0, 0.02, zc, 0.75, 0.93, 1.0);
  if (s > 1) return T.AIR;
  const so = ell(x, y, z, 0, 0.02, zc, 0.705, 0.885, 0.955);
  if (so > 1) return s > 0.965 ? T.SKIN : T.FAT;
  // Air spaces in the bone.
  if (ell(x, y, z, 0, -0.84, 0.12, 0.13, 0.05, 0.12) <= 1) return T.SINUS;
  if (ell(x, y, z, 0, -0.3, -0.42, 0.13, 0.1, 0.08) <= 1) return T.SINUS;
  const si = ell(x, y, z, 0, 0.02, zc, 0.645, 0.825, 0.895);
  if (si > 1) {
    const mid = ell(x, y, z, 0, 0.02, zc, 0.69, 0.87, 0.94) <= 1 && ell(x, y, z, 0, 0.02, zc, 0.66, 0.84, 0.91) > 1;
    return mid ? T.DIPLOE : T.BONE;
  }
  // Skull base.
  if (z < -0.28 && z > -0.62) {
    for (const sx of [-0.37, 0.37]) if (ell(x, y, z, sx, 0.12, -0.46, 0.23, 0.075, 0.08) <= 1) return T.DENSE;
    if (ell(x, y, z, 0, -0.05, -0.5, 0.18, 0.12, 0.05) <= 1) return T.BONE;
  }
  // Fluid spaces.
  for (const sx of [-0.11, 0.11]) {
    // Lateral ventricles: frontal horns, bodies curving out, and the trigones behind.
    const bend = sx * (0.03 + 0.12 * Math.max(0, y) ** 2);
    if (ell(x, y, z, sx * 0.85 + bend, -0.02, 0.22, 0.042 + 0.03 * Math.max(0, -y - 0.1), 0.27, 0.15) <= 1) return T.CSF;
    if (ell(x, y, z, sx * 1.75, 0.27, 0.13, 0.04, 0.07, 0.08) <= 1) return T.CSF;
  }
  if (ell(x, y, z, 0, 0.0, 0.02, 0.016, 0.13, 0.08) <= 1) return T.CSF;
  if (ell(x, y, z, 0, 0.4, -0.27, 0.05, 0.035, 0.07) <= 1) return T.CSF;
  if (Math.abs(x) < 0.007 && z > -0.15 && Math.abs(y) > 0.38) return T.FALX;
  // Cortex folds and the fluid around the brain.
  if (si > 0.965) return T.CSF;
  // Sulci: thin, winding fluid lines that reach in from the surface.
  const n1 = fbm(x * 7, y * 7, z * 7);
  if (si > 0.72 && Math.abs(n1) < 0.035 + 0.05 * (si - 0.72)) return T.CSF;
  // Gyri: the white matter reaches out into each fold.
  const wob = 1 + 0.22 * fbm(x * 5 + 3, y * 5, z * 5);
  if (ell(x, y, z, 0, 0, 0.2, 0.52 * wob, 0.68 * wob, 0.62) <= 1) {
    // Deep grey matter (basal ganglia and thalami).
    for (const sx of [-0.2, 0.2]) if (ell(x, y, z, sx, -0.05, 0.03, 0.08, 0.12, 0.1) <= 1 || ell(x, y, z, sx * 0.5, 0.12, 0.02, 0.07, 0.08, 0.08) <= 1) return T.GM;
    return T.WM;
  }
  return T.GM;
}

const HEAD_CT = [-1000, 45, -95, 1350, 520, 38, 27, 6, 75, 12, 120, 55, -960, 1900];
const HEAD_T2 = [0, 260, 820, 25, 220, 1080, 760, 2050, 180, 1950, 380, 330, 0, 15];
const HEAD_T1 = [0, 520, 1420, 25, 680, 640, 900, 210, 330, 240, 620, 560, 0, 15];
const HEAD_FLAIR = [0, 300, 700, 25, 240, 980, 700, 90, 200, 260, 320, 320, 0, 15];

/* ---------- Chest (CT and X-ray) ---------- */

interface Seg { ax: number; ay: number; az: number; bx: number; by: number; bz: number; r: number }

function lungShape(x: number, y: number, z: number) {
  // Each lung narrows towards its top and sits on the dome of the diaphragm.
  const cy = 0.03;
  const g = z > 0.42 ? Math.sqrt(Math.max(0, 1 - ((z - 0.42) / 0.46) ** 2)) : 1;
  if (g <= 0.02) return 0;
  // Wider at the bottom than at the top.
  const widen = 0.78 + 0.22 * Math.max(0, Math.min(1, (0.5 - z) / 1.0));
  for (const s of [-1, 1]) {
    const lx = s * (0.36 + 0.06 * (widen - 0.78) / 0.22);
    const dx = (x - lx) / (0.34 * g * widen), dy = (y - cy) / (0.42 * g);
    if (dx * dx + dy * dy > 1) continue;
    // Dome of the diaphragm under each lung (the right one a little higher), deeper at the back and sides.
    const across = 1 - ((x - lx) / (0.34 * widen)) ** 2;
    const base = -0.66 + 0.22 * Math.max(0, across) + (s < 0 ? 0.05 : 0) - 0.22 * Math.max(0, Math.min(1, (y - cy + 0.2) / 0.6));
    if (z >= base) return s;
  }
  return 0;
}

function vesselTree(): { segs: Seg[]; grid: Map<number, number[]> } {
  const r = rng(2024);
  const segs: Seg[] = [];
  const grow = (x: number, y: number, z: number, dx: number, dy: number, dz: number, len: number, rad: number, depth: number, side: number) => {
    let ex = x + dx * len, ey = y + dy * len, ez = z + dz * len;
    for (let k = 0; k < 6 && lungShape(ex, ey, ez) !== side; k++) { len *= 0.7; ex = x + dx * len; ey = y + dy * len; ez = z + dz * len; }
    segs.push({ ax: x, ay: y, az: z, bx: ex, by: ey, bz: ez, r: rad });
    if (depth >= 6) return;
    const n = depth < 3 ? 3 : 2;
    for (let i = 0; i < n; i++) {
      let nx = dx + (r() - 0.5) * 1.1, ny = dy + (r() - 0.5) * 1.1, nz = dz + (r() - 0.5) * 1.1;
      const m = Math.hypot(nx, ny, nz) || 1;
      nx /= m; ny /= m; nz /= m;
      grow(ex, ey, ez, nx, ny, nz, len * (0.6 + r() * 0.22), Math.max(0.0045, rad * 0.68), depth + 1, side);
    }
  };
  for (const side of [-1, 1]) {
    const hx = side * 0.17, hy = 0.0, hz = 0.12;
    const dirs: [number, number, number][] = [[side * 0.5, -0.2, 0.85], [side * 0.8, -0.4, 0.1], [side * 0.7, 0.4, 0.2], [side * 0.5, 0.2, -0.85], [side * 0.6, -0.5, -0.6], [side * 0.5, 0.6, -0.6]];
    for (const [dx, dy, dz] of dirs) {
      const m = Math.hypot(dx, dy, dz);
      grow(hx, hy, hz, dx / m, dy / m, dz / m, 0.18, 0.034, 0, side);
    }
  }
  // A coarse 3D grid so each pixel only checks the vessels near it.
  const grid = new Map<number, number[]>();
  const cell = (v: number) => Math.max(0, Math.min(19, Math.floor((v + 1) * 10)));
  segs.forEach((s, i) => {
    const x0 = cell(Math.min(s.ax, s.bx) - s.r), x1 = cell(Math.max(s.ax, s.bx) + s.r);
    const y0 = cell(Math.min(s.ay, s.by) - s.r), y1 = cell(Math.max(s.ay, s.by) + s.r);
    const z0 = cell(Math.min(s.az, s.bz) - s.r), z1 = cell(Math.max(s.az, s.bz) + s.r);
    for (let a = x0; a <= x1; a++) for (let b = y0; b <= y1; b++) for (let c = z0; c <= z1; c++) {
      const k = a * 400 + b * 20 + c;
      const l = grid.get(k);
      if (l) l.push(i); else grid.set(k, [i]);
    }
  });
  return { segs, grid };
}

function inVessel(tree: ReturnType<typeof vesselTree>, x: number, y: number, z: number) {
  const cell = (v: number) => Math.max(0, Math.min(19, Math.floor((v + 1) * 10)));
  const l = tree.grid.get(cell(x) * 400 + cell(y) * 20 + cell(z));
  if (!l) return false;
  for (const i of l) {
    const s = tree.segs[i]!;
    const vx = s.bx - s.ax, vy = s.by - s.ay, vz = s.bz - s.az;
    const wx = x - s.ax, wy = y - s.ay, wz = z - s.az;
    const L = vx * vx + vy * vy + vz * vz || 1;
    const t = Math.max(0, Math.min(1, (wx * vx + wy * vy + wz * vz) / L));
    const dx = wx - vx * t, dy = wy - vy * t, dz = wz - vz * t;
    if (dx * dx + dy * dy + dz * dz < s.r * s.r) return true;
  }
  return false;
}

function chestModel(contrast: boolean, table = true) {
  const tree = vesselTree();
  const vessel = contrast ? 320 : 42;
  const disc = (x: number, y: number, cx: number, cy: number, r: number) => (x - cx) ** 2 + (y - cy) ** 2 < r * r;
  const tube = (x: number, y: number, ax: number, ay: number, bx: number, by: number, r: number) => {
    const vx = bx - ax, vy = by - ay, L = vx * vx + vy * vy || 1;
    const t = Math.max(0, Math.min(1, ((x - ax) * vx + (y - ay) * vy) / L));
    return (x - ax - vx * t) ** 2 + (y - ay - vy * t) ** 2 < r * r;
  };
  return (x: number, y: number, z: number): number => {
    const cy = 0.05;
    // Body outline: neck at the top, shoulders, chest, upper abdomen.
    let a = 0.87 - 0.1 * ((z - 0.3) / 1.2) ** 2, b = 0.55 - 0.03 * ((z - 0.2) / 1.1) ** 2;
    if (z > 0.86) { a = 0.3; b = 0.3; } else if (z > 0.6) { const k = (z - 0.6) / 0.26; a = a + 0.1 * Math.sin(k * Math.PI * 0.85) - 0.55 * Math.max(0, k - 0.75) ** 1.5 * 4; }
    if (z < -0.6) b += (-0.6 - z) * 0.2;
    const th0 = Math.atan2(y - cy, x);
    a *= 1 + 0.035 * Math.cos(2 * th0) - 0.02 * Math.sin(th0);
    const bb = (x / a) ** 2 + ((y - cy) / b) ** 2;
    if (bb > 1) {
      const top = cy + 0.58 + 0.02;
      if (!table) return -1000;
      if (y > top && y < top + 0.03 && Math.abs(x) < 0.78) return 260;
      if (y > top + 0.05 && y < top + 0.07 && Math.abs(x) < 0.7) return 120;
      return -1000;
    }
    if (bb > 0.985) return 30;
    if (z > 0.84) {
      // Neck: windpipe, spine and muscle.
      if (disc(x, y, 0, -0.08, 0.05)) return disc(x, y, 0, -0.08, 0.04) ? -980 : 60;
      if (disc(x, y, 0, 0.12, 0.09)) return disc(x, y, 0, 0.12, 0.075) ? 260 : 880;
      return bb > 0.8 ? -90 : 48;
    }
    // Collar bones.
    if (z > 0.66 && z < 0.8 && Math.abs(z - (0.7 + 0.09 * Math.abs(x))) < 0.022 && Math.abs(x) > 0.06 && Math.abs(x) < 0.72 && y < cy - b + 0.16 && y > cy - b + 0.04) return 820;
    // Shoulder blades.
    if (z > 0.15 && z < 0.7 && Math.abs(Math.abs(x) - 0.5) < 0.17 && Math.abs(y - (cy + b - 0.09 + 0.12 * (Math.abs(x) - 0.5))) < 0.018) return 700;
    // Spine.
    const vy = cy + b - 0.27;
    if (disc(x, y, 0, vy, 0.105)) {
      if (frac(z / 0.13) < 0.17) return 90;
      return disc(x, y, 0, vy, 0.09) ? 250 + 30 * hash(Math.floor(x * 300), Math.floor(y * 300), 1) : 900;
    }
    const canal = vy + 0.15;
    if (disc(x, y, 0, canal, 0.045)) return 18;
    if (disc(x, y, 0, canal, 0.072) && y > canal - 0.03) return 780;
    if (Math.abs(x) < 0.022 && y > canal + 0.05 && y < canal + 0.15) return 720;
    if (Math.abs(y - (canal - 0.01)) < 0.022 && Math.abs(x) > 0.06 && Math.abs(x) < 0.17) return 700;
    // Ribs, curving around the chest wall.
    const rho = Math.sqrt(bb);
    if (rho > 0.76 && rho < 0.83 && z > -0.75 && z < 0.68) {
      const th = Math.atan2((y - cy) / b, x / a);
      const nearSternum = Math.abs(th + Math.PI / 2) < 0.45;
      const nearSpine = Math.abs(th - Math.PI / 2) < 0.28;
      if (!nearSternum && !nearSpine) {
        const back = y > cy;
        const ph = frac(z * 7.2 + (back ? 1.05 : -0.7) * Math.abs(x) + (back ? 0 : 0.35));
        if (ph < 0.26) return ph > 0.05 && ph < 0.21 && rho > 0.775 && rho < 0.815 ? 320 : 860;
      }
    }
    // Breastbone.
    if (Math.abs(x) < 0.075 && y > cy - b + 0.05 && y < cy - b + 0.115 && z > -0.45 && z < 0.55) return Math.abs(x) < 0.06 && y > cy - b + 0.06 && y < cy - b + 0.105 ? 300 : 820;
    // Fat and muscle under the skin.
    if (bb > 0.86) return -95 + 12 * hash(Math.floor(x * 200), Math.floor(y * 200), Math.floor(z * 50));
    if (bb > 0.7 && lungShape(x, y, z) === 0) return 50 + 6 * fbm(x * 12, y * 12, z * 12);
    // Windpipe, main airways and gullet.
    if (z > 0.22 && disc(x, y, 0, 0.16, 0.058)) return disc(x, y, 0, 0.16, 0.05) ? -985 : 65;
    if (z > 0.06 && z <= 0.22) {
      const off = 0.02 + (0.22 - z) * 1.25;
      for (const s of [-1, 1]) if (disc(x, y, s * off, 0.16 + (0.22 - z) * 0.3, 0.036)) return disc(x, y, s * off, 0.16 + (0.22 - z) * 0.3, 0.029) ? -980 : 60;
    }
    if (z > -0.6 && disc(x, y, 0.035, 0.24, 0.03)) return disc(x, y, 0.035, 0.24, 0.009) ? -900 : 36;
    // Great vessels.
    if (z > -0.05 && z < 0.4 && disc(x, y, -0.05, cy - 0.17, 0.068)) return vessel;
    if (z >= 0.38 && z < 0.47 && tube(x, y, -0.05, cy - 0.17, 0.1, 0.25, 0.062)) return vessel;
    if (z > -0.9 && z < 0.42 && disc(x, y, 0.1, 0.25, 0.058)) return vessel;
    if (z > 0.0 && z < 0.5 && disc(x, y, -0.15, cy - 0.12, 0.04)) return contrast ? 520 : 40;
    if (z > 0.03 && z < 0.2 && disc(x, y, 0.09, cy - 0.15, 0.066)) return contrast ? 380 : 40;
    if (z > 0.12 && z < 0.22 && (tube(x, y, 0.06, cy - 0.12, -0.24, cy - 0.04, 0.042) || tube(x, y, 0.09, cy - 0.12, 0.26, cy - 0.02, 0.04))) return contrast ? 380 : 40;
    // Heart in its fat.
    if (z > -0.65 && z < 0.08) {
      const h = ell(x, y, z, 0.08, cy - 0.13, -0.28, 0.31, 0.25, 0.35);
      if (h <= 1) {
        if (!contrast) return 40;
        // Pulmonary angiogram timing: the right heart is bright with contrast, the left heart less so.
        if (ell(x, y, z, -0.02, cy - 0.2, -0.3, 0.15, 0.1, 0.22) <= 1) return 330;
        if (ell(x, y, z, 0.15, cy - 0.08, -0.26, 0.13, 0.12, 0.2) <= 1) return 170;
        return 62 + 6 * fbm(x * 10, y * 10, z * 10);
      }
      if (ell(x, y, z, 0.08, cy - 0.13, -0.28, 0.35, 0.29, 0.39) <= 1) return -90;
    }
    // Lungs and their vessels.
    const lung = lungShape(x, y, z);
    if (lung !== 0) {
      if (inVessel(tree, x, y, z)) return contrast ? 280 : 38;
      return -875 + 70 * (y - 0.03) + 28 * fbm(x * 14, y * 14, z * 14) + 12 * hash(Math.floor(x * 400), Math.floor(y * 400), Math.floor(z * 120));
    }
    // Upper abdomen: liver, stomach, spleen.
    if (z < -0.45) {
      if (ell(x, y, z, -0.25, cy, -1.0, 0.62, 0.48, 0.6) <= 1) return (contrast ? 110 : 58) + 5 * fbm(x * 9, y * 9, z * 9);
      if (ell(x, y, z, 0.3, cy - 0.12, -0.82, 0.22, 0.18, 0.2) <= 1) return y < cy - 0.2 ? -950 : 28;
      if (ell(x, y, z, 0.47, cy + 0.2, -0.86, 0.14, 0.14, 0.2) <= 1) return contrast ? 120 : 48;
    }
    // Mediastinal fat.
    if (Math.abs(x) < 0.24 && y < 0.12 && y > cy - b + 0.1) return -88;
    return 40;
  };
}

/* ---------- Leg (X-ray) ---------- */

function chord(r: number, d: number) {
  return d * d < r * r ? 2 * Math.sqrt(r * r - d * d) : 0;
}

function legXray(lateral: boolean, cols: number, rows: number) {
  const out = new Float32Array(cols * rows);
  for (let v = 0; v < rows; v++) {
    const t = v / (rows - 1); // 0 knee .. 1 ankle
    const soft = 0.44 * (1 - 0.38 * t) * (1 + 0.12 * Math.exp(-(((t - 0.25) / 0.18) ** 2)));
    // Bones: the end of the thigh bone at the knee, the shin bones, the ankle bone below.
    const femur = t < 0.05, talus = t > 0.962;
    const inTib = t > 0.062 && t < 0.955;
    const flare = (e: number) => 1 + 0.75 * Math.max(0, 1 - e / 0.13) ** 2;
    const tibR = 0.115 * Math.max(flare(t - 0.062), flare(0.955 - t));
    for (let u = 0; u < cols; u++) {
      const x = (u / cols) * 2 - 1;
      const tc = lateral ? 0.04 : -0.08, fc = lateral ? -0.02 : 0.23;
      let mu = 1.25 * chord(soft, x * (1 + 0.04 * Math.sin(t * 9)));
      if (femur) mu += 3.2 * chord(0.25, x - tc) + 2 * chord(0.235, x - tc);
      if (talus) mu += 3.4 * chord(0.17, x - tc * 0.6);
      if (inTib) {
        const end = Math.max(0, 1 - Math.min(t - 0.062, 0.955 - t) / 0.12);
        mu += (6.5 - 3.4 * end) * (chord(tibR, x - tc) - chord(tibR * (0.62 + 0.25 * end), x - tc)) + (1.4 + 2.2 * end) * chord(tibR * (0.62 + 0.25 * end), x - tc);
        if (t > 0.1) {
          const fr = 0.05 * (1 + 0.6 * Math.max(0, 1 - (0.955 - t) / 0.1) + 0.4 * Math.max(0, 1 - (t - 0.1) / 0.08));
          mu += 6 * (chord(fr, x - fc) - chord(fr * 0.5, x - fc)) + 1.8 * chord(fr * 0.5, x - fc);
        }
      }
      // Trabecular texture inside the bone ends.
      const tex = 1 + 0.06 * fbm(u / 3, v / 3, 4);
      out[v * cols + u] = Math.pow(mu * tex, 0.85) * 1450 + gauss(u, v, 9) * 16;
    }
  }
  return soften(out, cols, rows);
}

/* ---------- Abdomen (ultrasound) ---------- */

function usFrame(i: number, cols: number, rows: number, count: number) {
  const out = new Float32Array(cols * rows);
  const breath = 0.025 * Math.sin((i / count) * Math.PI * 2);
  const half = (35 * Math.PI) / 180;
  for (let v = 0; v < rows; v++) {
    for (let u = 0; u < cols; u++) {
      const x = (u / cols - 0.5) * 2, y = v / rows;
      const r = Math.hypot(x * 0.9, y + 0.08) - 0.08, th = Math.atan2(x * 0.9, y + 0.08);
      if (r < 0 || r > 0.98 || Math.abs(th) > half) continue;
      const py = y - breath;
      // Echo strength of what the sound meets.
      let e = 0.52;
      const gb = ((x + 0.12) / 0.17) ** 2 + ((py - 0.48) / 0.09) ** 2;
      const kid = ((x - 0.28) / 0.17) ** 2 + ((py - 0.74) / 0.1) ** 2;
      if (gb <= 1) e = 0.02;
      else if (kid <= 1) e = kid < 0.35 ? 0.85 : 0.32;
      else if (Math.abs(py - (0.86 - 0.3 * x * x)) < 0.012) e = 1.0;
      else if (py > 0.86 - 0.3 * x * x) e = 0.25;
      else if (Math.abs(((x + 0.2) / 0.05) ** 2 + ((py - 0.3) / 0.035) ** 2 - 1) < 0.5) e = 0.05;
      // Brighter tissue behind fluid (acoustic enhancement).
      if (gb > 1 && Math.abs(x + 0.12) < 0.15 && py > 0.5 && py < 0.75) e *= 1.35;
      if (r < 0.035) e = 0.9;
      const k = Math.floor(i / 2);
      const sp = 0.6 + 0.4 * Math.abs(hash(Math.floor(r * 260), Math.floor(th * 180), k)) + 0.3 * Math.abs(hash(Math.floor(r * 520), Math.floor(th * 360), k + 99));
      const gain = 0.85 + 0.25 * r;
      out[v * cols + u] = Math.max(0, Math.min(255, e * sp * gain * 205));
    }
  }
  return out;
}

/* ---------- Studies ---------- */

const CT_HEAD: WindowPreset[] = [
  { key: 'brain', center: 40, width: 80 }, { key: 'subdural', center: 75, width: 215 }, { key: 'stroke', center: 32, width: 8 * 5 }, { key: 'bone', center: 600, width: 2800 },
];
const CT_CHEST: WindowPreset[] = [
  { key: 'mediastinum', center: 40, width: 400 }, { key: 'lung', center: -600, width: 1500 }, { key: 'bone', center: 400, width: 1800 }, { key: 'abdomen', center: 50, width: 350 },
];

export type DemoKind = 'ct-head' | 'ct-chest' | 'ctpa' | 'mr-brain' | 'xr-chest' | 'xr-leg' | 'us-abdomen';

/** Picks the demo study that fits a request (modality and body part, in English or as written). */
export function demoKindFor(modality: string | undefined, bodyPart: string | undefined): DemoKind {
  const m = (modality ?? '').toUpperCase();
  const b = (bodyPart ?? '').toLowerCase();
  const head = /head|brain|skull|سەر|مێشک|رأس|دماغ/.test(b);
  const limb = /leg|tibia|fibula|knee|ankle|arm|wrist|hand|foot|limb|femur|قاچ|ساق/.test(b);
  if (m.includes('ULTRA') || m === 'US' || /ultrasound|abdomen|سکاڵا|بطن/.test(b) && !m.includes('CT')) return 'us-abdomen';
  if (m.includes('MR')) return 'mr-brain';
  if (m.includes('CT')) return head ? 'ct-head' : /angio|embol|ctpa/.test(b) ? 'ctpa' : 'ct-chest';
  if (m.includes('X') || m.includes('FLUORO') || m.includes('MAMMO') || /x-?ray/.test(b)) return limb ? 'xr-leg' : 'xr-chest';
  if (head) return 'ct-head';
  if (limb) return 'xr-leg';
  return 'ct-chest';
}

export function demoStudy(kind: DemoKind, patient: Study['patient'], when = new Date()): Study {
  const date = when.toISOString().slice(0, 10);
  const base = { date, institution: 'KHS Demo Imaging Centre', patient, accession: `DEMO-${date.replace(/-/g, '')}`, synthetic: true };

  if (kind === 'ct-head') {
    const n = 36, z0 = -0.6, dz = 5 / 120;
    const f = (i: number) => plane(256, 256, (x, y, z) => HEAD_CT[headTissue(x, y, z)]!, (u, v) => [(u + 0.5) / 128 - 1, (v + 0.5) / 128 - 1, z0 + i * dz], (u, v, val) => gauss(u, v, i) * 4 + (val > 0 && val < 90 ? fbm(u / 9, v / 9, i / 3) * 4 : 0));
    return { ...base, description: 'CT HEAD WITHOUT CONTRAST', series: [
      { uid: 'demo.cthead.2', number: 2, description: 'Axial 5mm Brain', modality: 'CT', count: n, cols: 256, rows: 256, spacing: [0.9375, 0.9375], thickness: 5, location: (i) => -60 + i * 5, window: { center: 40, width: 80 }, presets: CT_HEAD, orient: ['A', 'L', 'P', 'R'], unit: 'HU', frame: cached(n, f), scanner: '120 kV · 280 mAs' },
      { uid: 'demo.cthead.3', number: 3, description: 'Axial 5mm Bone', modality: 'CT', count: n, cols: 256, rows: 256, spacing: [0.9375, 0.9375], thickness: 5, location: (i) => -60 + i * 5, window: { center: 600, width: 2800 }, presets: CT_HEAD, orient: ['A', 'L', 'P', 'R'], unit: 'HU', frame: cached(n, f), scanner: '120 kV · 280 mAs' },
    ] };
  }

  if (kind === 'mr-brain') {
    const n = 24, z0 = -0.5, dz = 6 / 120;
    const mk = (tab: number[]) => cached(n, (i) => plane(256, 256, (x, y, z) => tab[headTissue(x, y, z)]!, (u, v) => [(u + 0.5) / 128 - 1, (v + 0.5) / 128 - 1, z0 + i * dz], (u, v, val) => Math.abs(gauss(u, v, i + 50) * 22 + (val > 0 ? 0 : 6))));
    const s = (num: number, desc: string, tab: number[], c: number, w: number): Series => ({ uid: `demo.mr.${num}`, number: num, description: desc, modality: 'MR', count: n, cols: 256, rows: 256, spacing: [0.9375, 0.9375], thickness: 5, location: (i) => -48 + i * 6, window: { center: c, width: w }, presets: [{ key: 'default', center: c, width: w }, { key: 'full', center: 1100, width: 2200 }], orient: ['A', 'L', 'P', 'R'], unit: '', frame: mk(tab), scanner: '1.5 T' });
    return { ...base, description: 'MRI BRAIN', series: [
      s(3, 'Ax T2 FSE', HEAD_T2, 1000, 2000), s(4, 'Ax T1 SE', HEAD_T1, 750, 1500), s(5, 'Ax T2 FLAIR', HEAD_FLAIR, 600, 1200),
    ] };
  }

  if (kind === 'ct-chest' || kind === 'ctpa') {
    const contrast = kind === 'ctpa';
    const f3 = chestModel(contrast);
    const n = 64, z0 = 0.86, dz = 5 / 180;
    const axial = cached(n, (i) => plane(256, 256, f3, (u, v) => [(u + 0.5) / 128 - 1, (v + 0.5) / 128 - 1, z0 - i * dz], (u, v) => gauss(u, v, i) * 11));
    const mprCols = 256, mprRows = 200;
    const zAt = (v: number) => 0.9 - (v / mprRows) * 1.85;
    const cor = cached(48, (i) => plane(mprCols, mprRows, f3, (u, v) => [(u + 0.5) / 128 - 1, -0.45 + i * 0.022, zAt(v)], (u, v) => gauss(u, v, i + 300) * 11));
    const sag = cached(48, (i) => plane(mprCols, mprRows, f3, (u, v) => [-0.55 + i * 0.023, (u + 0.5) / 128 - 1, zAt(v)], (u, v) => gauss(u, v, i + 600) * 11));
    const sp: [number, number] = [1.40625, 1.40625];
    const mprSp: [number, number] = [1.40625, (1.85 * 180) / mprRows];
    const desc = contrast ? 'CT PULMONARY ANGIOGRAM' : 'CT CHEST';
    const kv = contrast ? '100 kV · 160 mAs · contrast' : '120 kV · 180 mAs';
    return { ...base, description: desc, series: [
      { uid: 'demo.chest.2', number: 2, description: contrast ? 'CTPA 5mm Mediastinum' : 'Axial 5mm Mediastinum', modality: 'CT', count: n, cols: 256, rows: 256, spacing: sp, thickness: 5, location: (i) => 150 - i * 5, window: contrast ? { center: 100, width: 700 } : { center: 40, width: 400 }, presets: CT_CHEST, orient: ['A', 'L', 'P', 'R'], unit: 'HU', frame: axial, scanner: kv },
      { uid: 'demo.chest.3', number: 3, description: 'Axial 5mm Lung', modality: 'CT', count: n, cols: 256, rows: 256, spacing: sp, thickness: 5, location: (i) => 150 - i * 5, window: { center: -600, width: 1500 }, presets: CT_CHEST, orient: ['A', 'L', 'P', 'R'], unit: 'HU', frame: axial, scanner: kv },
      { uid: 'demo.chest.4', number: 4, description: 'Coronal MPR 4mm', modality: 'CT', count: 48, cols: mprCols, rows: mprRows, spacing: mprSp, thickness: 4, location: (i) => -81 + i * 4, window: { center: 40, width: 400 }, presets: CT_CHEST, orient: ['S', 'L', 'I', 'R'], unit: 'HU', frame: cor, scanner: kv },
      { uid: 'demo.chest.5', number: 5, description: 'Sagittal MPR 4mm', modality: 'CT', count: 48, cols: mprCols, rows: mprRows, spacing: mprSp, thickness: 4, location: (i) => -99 + i * 4, window: { center: 40, width: 400 }, presets: CT_CHEST, orient: ['S', 'P', 'I', 'A'], unit: 'HU', frame: sag, scanner: kv },
    ] };
  }

  if (kind === 'xr-chest') {
    const f3 = chestModel(false, false);
    const proj = (lateral: boolean) => {
      const cols = 220, rows = 240;
      const out = new Float32Array(cols * rows);
      const S = 44;
      for (let v = 0; v < rows; v++) {
        const z = 1.0 - (v / rows) * 1.95;
        for (let u = 0; u < cols; u++) {
          const p = (u / cols) * 2.1 - 1.05;
          let sum = 0;
          for (let k = 0; k < S; k++) {
            const d = -0.95 + (k / (S - 1)) * 1.9;
            const hu = lateral ? f3(d, p * 0.75 + 0.05, z) : f3(p, d * 0.65 + 0.05, z);
            // Attenuation along the ray; bone absorbs more than its density alone suggests.
            sum += Math.max(0, (hu + 1000) / 1000) * (hu > 250 ? 1 + (hu - 250) / 2400 : 1);
          }
          // Digital X-rays show the log of absorbed X-rays: air dark, bone and heart bright.
          out[v * cols + u] = Math.pow(sum / S, 0.8) * (lateral ? 3300 : 4300);
        }
      }
      soften(out, cols, rows);
      for (let k = 0; k < out.length; k++) out[k]! += gauss(k % cols, Math.floor(k / cols), lateral ? 2 : 1) * 14;
      return out;
    };
    const s = (num: number, desc: string, lateral: boolean): Series => ({ uid: `demo.cxr.${num}`, number: num, description: desc, modality: 'DX', count: 1, cols: 220, rows: 240, spacing: [1.95, 1.95], window: { center: 2000, width: 3000 }, presets: [{ key: 'default', center: 2000, width: 3000 }, { key: 'bone', center: 2400, width: 1500 }, { key: 'softTissue', center: 1500, width: 2200 }], orient: lateral ? ['', 'P', '', 'A'] : ['', 'L', '', 'R'], unit: '', frame: cached(1, () => proj(lateral)), scanner: lateral ? '110 kV · 8 mAs' : '120 kV · 2.5 mAs' });
    return { ...base, description: 'XR CHEST', series: [s(1, 'Chest PA', false), s(2, 'Chest Lateral', true)] };
  }

  if (kind === 'xr-leg') {
    const s = (num: number, desc: string, lateral: boolean): Series => ({ uid: `demo.leg.${num}`, number: num, description: desc, modality: 'DX', count: 1, cols: 160, rows: 300, spacing: [1.5, 1.5], window: { center: 1500, width: 2600 }, presets: [{ key: 'default', center: 1500, width: 2600 }, { key: 'bone', center: 2000, width: 1600 }, { key: 'softTissue', center: 700, width: 1400 }], orient: lateral ? ['', 'P', '', 'A'] : ['', 'L', '', 'R'], unit: '', frame: cached(1, () => legXray(lateral, 160, 300)), scanner: '60 kV · 4 mAs' });
    return { ...base, description: 'XR TIBIA AND FIBULA LEFT', series: [s(1, 'Tib/Fib AP', false), s(2, 'Tib/Fib Lateral', true)] };
  }

  // Ultrasound: a moving loop.
  const n = 40;
  return { ...base, description: 'US ABDOMEN', series: [
    { uid: 'demo.us.1', number: 1, description: 'RUQ Liver / GB cine', modality: 'US', count: n, cols: 320, rows: 260, spacing: [0.5, 0.5], window: { center: 128, width: 255 }, presets: [{ key: 'default', center: 128, width: 255 }, { key: 'contrastHigh', center: 110, width: 160 }], unit: '', cine: true, fps: 16, frame: cached(n, (i) => usFrame(i, 320, 260, n)), scanner: 'C5-1 · 4.0 MHz · Gain 52 dB' },
  ] };
}
