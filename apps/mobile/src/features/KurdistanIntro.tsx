import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, G, Path, RadialGradient, Rect, Stop, LinearGradient as SvgLinear } from 'react-native-svg';
import { useLang, useT } from '@/lib/i18n';
import { BRAND, colors, Icon, Text } from '@/ui';
import { PLUS, RAYS, WORD_EN, WORD_KHS, WORD_KU } from '@/ui/brand/marks';

/**
 * The Kurdistan welcome animation after sign-in (about 12 seconds). Everything is drawn as vectors,
 * so it is sharp on every screen, and only transforms and opacity move, so it stays smooth on phones.
 * 1. Dawn over the mountains: stars fade, the sun rises behind layered ridges, mist and birds drift;
 *    "Welcome back, <first name>".
 * 2. Erbil Citadel at golden hour: the mound, the ring of house walls, the main gate with its flag,
 *    windows lighting up one by one, the city behind.
 * 3. The Kurdistan flag waving, then its sun becomes the KHS mark and the title appears.
 * Three segments at the top show progress. "Skip" is the only way to leave early;
 * otherwise the animation plays to the end and moves on by itself.
 */

const TOTAL = 13000;
const NATIVE = Platform.OS !== 'web';
const GOLD = '#FDB913';
const RED = colors.flagRed;
const GREEN = colors.flagGreen;
const SHOTS = [
  { from: 0, to: 4300 },
  { from: 3900, to: 8300 },
  { from: 7900, to: TOTAL },
] as const;
const FADE = 650;
const RIBBONS = ['#E3232C', '#FFFFFF', '#0F7B42'];
/** The 21 rays of the KHS sun, one path each, so they can shoot out one after another. */
const RAY_LIST = RAYS.split('Z').filter(Boolean).map((d) => d + 'Z');
/** Light beams: 14 thin wedges from the centre. */
const BEAMS = Array.from({ length: 14 }, (_, i) => {
  const a = (i / 14) * Math.PI * 2;
  const w = 0.07;
  const p = (t: number) => `${(Math.cos(t) * 100).toFixed(1)},${(Math.sin(t) * 100).toFixed(1)}`;
  return `M0,0L${p(a - w)}L${p(a + w)}Z`;
});

// The 21-ray Kurdistan sun, on a 24 by 24 box.
const SUN = 'M12.00 2.00 L12.92 5.87 L14.95 2.44 L14.69 6.41 L17.63 3.74 L16.22 7.46 L19.82 5.77 L17.37 8.90 L21.31 8.35 L18.04 10.62 L21.97 11.25 L18.18 12.46 L21.75 14.23 L17.77 14.27 L20.66 17.00 L16.85 15.87 L18.80 19.33 L15.49 17.12 L16.34 21.01 L13.83 17.92 L13.49 21.89 L12.00 18.20 L10.51 21.89 L10.17 17.92 L7.66 21.01 L8.51 17.12 L5.20 19.33 L7.15 15.87 L3.34 17.00 L6.23 14.27 L2.25 14.23 L5.82 12.46 L2.03 11.25 L5.96 10.62 L2.69 8.35 L6.63 8.90 L4.18 5.77 L7.78 7.46 L6.37 3.74 L9.31 6.41 L9.05 2.44 L11.08 5.87Z';

/* ---------- Drawing helpers (computed once) ---------- */

/** A small seeded random generator, so the scenery is the same on every device. */
function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A mountain ridge across a 1000 by 400 box: midpoint displacement, then a filled shape and its top line. */
function ridge(seed: number, base: number, rough: number) {
  const r = rng(seed);
  const n = 128;
  const ys = new Array<number>(n + 1).fill(0);
  ys[0] = base + (r() - 0.5) * rough;
  ys[n] = base + (r() - 0.5) * rough;
  let step = n;
  let amp = rough;
  while (step > 1) {
    const half = step / 2;
    for (let i = half; i < n; i += step) ys[i] = (ys[i - half]! + ys[i + half]!) / 2 + (r() - 0.5) * amp;
    step = half;
    amp *= 0.55;
  }
  const pts = ys.map((y, i) => `${((i / n) * 1000).toFixed(1)} ${Math.max(8, y).toFixed(1)}`);
  return { fill: `M0 400 L${pts.join(' L')} L1000 400 Z`, line: `M${pts.join(' L')}` };
}

const MOUNTAINS = [
  { ...ridge(11, 140, 300), top: '#A79CC4', bottom: '#8E86B2', rim: 0.7 },
  { ...ridge(23, 200, 240), top: '#6F6A9E', bottom: '#5A5888', rim: 0.5 },
  { ...ridge(37, 255, 190), top: '#3E4772', bottom: '#2E3758', rim: 0.32 },
  { ...ridge(41, 305, 140), top: '#1F3A3C', bottom: '#162B2C', rim: 0.18 },
  { ...ridge(53, 350, 90), top: '#0E241E', bottom: '#081812', rim: 0 },
];

const STARS = (() => {
  const r = rng(7);
  return Array.from({ length: 46 }, () => ({ x: r(), y: r() * 0.55, s: 1 + r() * 1.8, o: 0.4 + r() * 0.6 }));
})();

/** The city behind the citadel: blocks, a few minarets and domes, on a 1000 by 200 box. */
const CITY = (() => {
  const r = rng(91);
  let d = '';
  let x = 0;
  while (x < 1000) {
    const w = 14 + r() * 30;
    const h = 30 + r() * 60;
    d += `M${x.toFixed(1)} 200 V${(200 - h).toFixed(1)} H${(x + w).toFixed(1)} V200 Z `;
    x += w + r() * 4;
  }
  // Minarets: a shaft, a balcony, a slimmer upper shaft and a pointed cap.
  for (const mx of [120, 335, 690, 905]) {
    d += `M${mx} 200 V96 h8 V200 Z M${mx - 3} 96 h14 v-5 h-14 Z M${mx + 1.5} 91 V70 h5 V91 Z M${mx + 0.5} 70 h7 v-3 h-7 Z M${mx + 4} 52 l3.5 15 h-7 Z `;
  }
  for (const [cx, rr] of [[230, 26], [770, 34]] as const) {
    d += `M${cx - rr} 140 A${rr} ${rr} 0 0 1 ${cx + rr} 140 V200 H${cx - rr} Z `;
  }
  return d;
})();

/**
 * Erbil Citadel on a 1000 by 400 box, drawn from photographs of the real site: the steep earth mound
 * (the tell), the unbroken ring of brick house fronts along its edge (rows of small windows, arched top
 * windows, diamond brickwork, wooden balconies, half-round buttresses at the foot), and the Grand Gate on
 * the south side (tower with one arched window, pointed arch under an open timber balcony, the big block
 * with a rounded corner, eight tall arched windows and two rows of smaller ones, long plain walls with
 * groups of slit windows), the slope faced with river stones and the walled stairway down to the square. Shapes of one colour are merged into one path, so it stays light to draw.
 */
const CITADEL = (() => {
  const r = rng(5);
  const f = (n: number) => n.toFixed(1);
  const u = (x: number) => (x - 500) / 420;
  // Seen from the square below: the far ends of the ring are smaller and sit a little lower.
  const base = (x: number) => 206 + 16 * u(x) ** 2;
  const sc = (x: number) => 1 - 0.36 * u(x) ** 2;
  const P: Record<string, string> = {};
  const add = (k: string, d: string) => { P[k] = (P[k] ?? '') + d; };
  const rect = (x: number, y: number, w: number, h: number) => `M${f(x)} ${f(y)}h${f(w)}v${f(h)}h${f(-w)}Z`;
  const arch = (x: number, y: number, w: number, h: number) => `M${f(x)} ${f(y + h)}V${f(y + w / 2)}A${f(w / 2)} ${f(w / 2)} 0 0 1 ${f(x + w)} ${f(y + w / 2)}V${f(y + h)}Z`;
  const glow: string[] = ['', '', '', ''];
  let lit = 0;
  const win = (x: number, y: number, w: number, h: number, kind: 'rect' | 'arch' = 'rect') => {
    const d = kind === 'arch' ? arch(x, y, w, h) : rect(x, y, w, h);
    add('win', d);
    // About a third of the windows light up as evening falls, in four waves.
    if (r() > 0.64 && lit < 90) { glow[Math.floor(r() * 4)] += d; lit++; }
  };
  const TONES = ['wallA', 'wallB', 'wallC'];

  // The ring of house fronts, left and right of the gate.
  const run = (from: number, to: number) => {
    let x = from;
    let back = false;
    while (x < to - 6) {
      const s = sc(x);
      const w = Math.min(to - x, (34 + r() * 42) * s);
      const xc = x + w / 2;
      const ss = sc(xc);
      const h = (56 + r() * 46) * ss * (back ? 0.92 : 1);
      const bottom = base(xc) + 6;
      const top = base(xc) - h - (back ? 2 * ss : 0);
      add(back ? 'wallC' : TONES[Math.floor(r() * 2)]!, rect(x, top, w, bottom - top));
      add('cap', rect(x, top, w, 2.2 * ss));
      add('capShade', rect(x, top + 2.2 * ss, w, 1.1 * ss));
      if (!back) add('edge', rect(x, top, 2.4 * ss, bottom - top));
      add('edgeLit', rect(x + w - 1.4 * ss, top, 1.4 * ss, bottom - top));
      const kind = r();
      const step = 9 * ss;
      const cols = Math.max(1, Math.floor((w - 6 * ss) / step));
      const x0 = x + (w - cols * step) / 2 + step / 2;
      if (kind < 0.3) {
        // Arched windows along the top floor, square ones below.
        for (let i = 0; i < cols; i++) win(x0 + i * step - 2.1 * ss, top + 8 * ss, 4.2 * ss, 9 * ss, 'arch');
        for (let i = 0; i < cols; i++) if (r() > 0.25) win(x0 + i * step - 1.8 * ss, top + 25 * ss, 3.6 * ss, 5.5 * ss);
        if (h > 76 * ss) for (let i = 0; i < cols; i += 2) win(x0 + i * step - 1.2 * ss, top + 40 * ss, 2.4 * ss, 4 * ss);
      } else if (kind < 0.55) {
        // A band of diamond brickwork under the parapet.
        const y = top + 6 * ss;
        const dw = 5 * ss;
        let z = `M${f(x + 2 * ss)} ${f(y + 3 * ss)}`;
        for (let xx = x + 2 * ss; xx < x + w - dw; xx += dw) z += `L${f(xx + dw / 2)} ${f(y)}L${f(xx + dw)} ${f(y + 3 * ss)}L${f(xx + dw / 2)} ${f(y + 6 * ss)}L${f(xx)} ${f(y + 3 * ss)}`;
        add('pattern', z);
        for (let i = 0; i < cols; i++) if (r() > 0.2) win(x0 + i * step - 1.6 * ss, top + 17 * ss, 3.2 * ss, 5 * ss);
        for (let i = 0; i < cols; i++) if (r() > 0.45) win(x0 + i * step - 1.6 * ss, top + 30 * ss, 3.2 * ss, 5 * ss);
      } else if (kind < 0.8 && w > 26 * ss) {
        // A wooden balcony on beams (shanashil).
        for (let i = 0; i < cols; i++) if (r() > 0.3) win(x0 + i * step - 1.8 * ss, top + 9 * ss, 3.6 * ss, 6 * ss);
        const bw = Math.min(w * 0.62, 34 * ss);
        const bx = x + (w - bw) / 2;
        const by = top + h * 0.36;
        add('timberDark', rect(bx + 2 * ss, by - 7 * ss, bw - 4 * ss, 7 * ss));
        add('timber', rect(bx, by, bw, 4.5 * ss));
        add('timberLit', rect(bx, by, bw, 1.1 * ss));
        for (let bxx = bx + 1.5 * ss; bxx < bx + bw - 1.5 * ss; bxx += 4.5 * ss) add('timberDark', rect(bxx, by + 4.5 * ss, 1.8 * ss, 3.6 * ss));
      } else {
        for (let i = 0; i < cols; i++) if (r() > 0.55) win(x0 + i * step - 1.6 * ss, top + (10 + r() * 22) * ss, 3.2 * ss, 5 * ss);
      }
      // Half-round buttresses at the foot of the wall.
      if (r() < 0.55) {
        const n = 1 + Math.floor(r() * 3);
        for (let k = 0; k < n; k++) {
          const bw = (8 + r() * 4) * ss;
          const bh = (15 + r() * 12) * ss;
          const bx = x + ((k + 0.5) / n) * w - bw / 2;
          add('butt', `M${f(bx)} ${f(bottom)}V${f(bottom - bh + bw / 2)}A${f(bw / 2)} ${f(bw / 2)} 0 0 1 ${f(bx + bw)} ${f(bottom - bh + bw / 2)}V${f(bottom)}Z`);
          add('buttShade', rect(bx, bottom - bh + bw / 2, bw * 0.38, bh - bw / 2));
        }
      }
      back = !back && r() > 0.4;
      x += w;
    }
  };
  run(128, 352);
  run(726, 872);
  // The ends of the ring turn away from us.
  add('wallC', `M106 ${f(base(106) + 6)}V${f(base(106) - 34)}L128 ${f(base(128) - 50)}V${f(base(128) + 6)}Z`);
  add('shadeSide', `M106 ${f(base(106) + 6)}V${f(base(106) - 34)}L128 ${f(base(128) - 50)}V${f(base(128) + 6)}Z`);
  add('wallA', `M872 ${f(base(872) + 6)}V${f(base(872) - 50)}L894 ${f(base(894) - 34)}V${f(base(894) + 6)}Z`);

  // Faint brick courses, so the big plain walls read as brickwork.
  const courses = (x: number, w: number, y0: number, y1: number, gap = 4) => {
    for (let y = y0 + gap; y < y1 - 1; y += gap) add('course', `M${f(x)} ${f(y)}h${f(w)}`);
  };
  const GY = 221;
  // The Grand Gate, as it stands on the south side. Long plain walls either side, each with one group of
  // four tall slit windows high up.
  add('wallB', rect(352, 134, 82, GY - 134));
  add('wallB', rect(674, 124, 52, GY - 124));
  courses(352, 82, 134, GY);
  courses(674, 52, 124, GY);
  add('cap', rect(352, 132.6, 82, 2.4) + rect(674, 122.6, 52, 2.4));
  add('capShade', rect(352, 135, 82, 1.2) + rect(674, 125, 52, 1.2));
  for (const sx of [384, 391, 398, 405]) win(sx, 146, 3.4, 16, 'arch');
  for (const sx of [688, 695, 702, 709]) win(sx, 150, 3.4, 16, 'arch');
  // The tower on the left of the arch, slightly tapering, with one arched window and two small ones.
  add('wallA', `M433 ${GY}L435.5 110H472.5L475 ${GY}Z`);
  courses(435, 38, 110, GY);
  add('edge', `M433 ${GY}L435.5 110H438.8L436.3 ${GY}Z`);
  add('cap', rect(434.6, 107.6, 38.8, 3));
  add('capShade', rect(434.6, 110.6, 38.8, 1.2));
  add('cap', rect(447, 125.4, 14, 2.2));
  add('wallC', arch(447.6, 128, 12.8, 21));
  win(449.6, 130, 8.8, 18, 'arch');
  add('cap', rect(442, 155, 9, 1.6) + rect(457, 155, 9, 1.6));
  win(443.2, 157, 6.6, 9);
  win(458.2, 157, 6.6, 9);
  // The arch, set back under an open timber balcony with a beamed roof and an iron railing.
  add('wallC', rect(474, 113, 60, GY - 113));
  courses(474, 60, 154, GY);
  add('timber', rect(472, 111.4, 64, 6.4));
  add('timberLit', rect(472, 111.4, 64, 1.4));
  for (let bx = 473; bx < 535; bx += 4) add('timberDark', rect(bx, 117.8, 2, 2.6));
  add('shadow', rect(475, 120.4, 58, 15.6));
  for (const px of [486, 498, 510, 522]) add('timberLit', rect(px, 120.4, 1.8, 15.6));
  add('rail', rect(474, 135.4, 60, 1.3) + rect(474, 140.2, 60, 0.8));
  for (let rx = 475; rx < 534; rx += 2.6) add('rail', rect(rx, 136.7, 0.55, 3.6));
  add('timber', rect(472, 141, 64, 4.6));
  add('timberLit', rect(472, 141, 64, 1.1));
  for (let bx = 473; bx < 535; bx += 5) add('timberDark', rect(bx, 145.6, 2, 3.4));
  // A pointed arch in a recessed frame; the corner of the big block rounds out beside it.
  const pointed = (l: number, w: number, spring: number, top: number, rad: number) =>
    `M${f(l)} ${GY}V${f(spring)}A${rad} ${rad} 0 0 1 ${f(l + w / 2)} ${f(top)}A${rad} ${rad} 0 0 1 ${f(l + w)} ${f(spring)}V${GY}Z`;
  add('frame', rect(480.5, 156, 39, GY - 156));
  add('cap', pointed(484, 32, 184, 161, 26));
  add('shadow', pointed(487.4, 25.2, 185, 166.5, 21));
  add('door', pointed(491, 18, 195, 181, 14));
  add('cyl', rect(514, 149, 22, GY - 149));
  // The big block on the right: eight tall arched windows under small hoods, a string course, a row of
  // square windows and a row of small ones; the parapet steps up at the right end.
  add('wallA', rect(534, 100, 140, GY - 100));
  add('wallA', rect(632, 87, 42, 14));
  courses(534, 140, 100, GY);
  courses(632, 42, 87, 101);
  add('cap', rect(533, 98.4, 99.6, 2.6) + rect(631, 85.6, 44, 2.6));
  add('capShade', rect(533, 101, 99.6, 1.2) + rect(631, 88.2, 44, 1.2));
  add('edgeLit', rect(672, 87, 2, GY - 87));
  for (let i = 0; i < 8; i++) {
    const c = 545 + i * 17.14;
    add('cap', rect(c - 6, 106.4, 12, 2.4));
    add('capShade', rect(c - 6, 108.8, 12, 0.9));
    add('wallC', arch(c - 5, 110.6, 10, 22));
    win(c - 3.8, 112, 7.6, 19.6, 'arch');
  }
  add('cap', rect(534, 138.6, 140, 1.4));
  add('capShade', rect(534, 140, 140, 1.1));
  for (let i = 0; i < 6; i++) {
    const c = 549 + i * 23.4;
    add('cap', rect(c - 5, 152.2, 10, 1.6));
    win(c - 3.6, 154.2, 7.2, 11.6);
  }
  for (let i = 0; i < 9; i++) {
    const c = 545 + i * 15.6;
    add('cap', rect(c - 3.4, 178.6, 6.8, 1.2));
    win(c - 2.2, 180.2, 4.4, 6);
  }
  // A terrace with a band of patterned brick below the gate.
  add('wallB', rect(376, 219, 318, 12));
  add('cap', rect(376, 217.8, 318, 2));
  for (let dx = 382; dx < 690; dx += 8) add('pattern', `M${dx} 225l2.6 -2.6l2.6 2.6l-2.6 2.6Z`);
  // The slope under the gate is faced with rounded river stones; a walled stairway runs straight down
  // from the arch to the square.
  const gl = (y: number) => 380 - 62 * ((y - 231) / 150) ** 1.7;
  const gr = (y: number) => 690 + 66 * ((y - 231) / 150) ** 1.7;
  let glacis = `M380 231L690 231`;
  for (let y = 236; y <= 381; y += 5) glacis += `L${f(gr(y))} ${f(y)}`;
  for (let y = 381; y >= 231; y -= 5) glacis += `L${f(gl(y))} ${f(y)}`;
  add('glacis', glacis + 'Z');
  add('glacisShade', glacis + 'Z');
  for (let y = 235, row = 0; y < 380; y += 4.4, row++) {
    const l = gl(y);
    const rr = gr(y);
    for (let x = l + 3 + (row % 2) * 2.8 + r() * 1.2; x < rr - 6; x += 5.6) {
      if (x > 473 && x < 527) continue;
      const near = Math.min(x - l, rr - x) < 30 || y > 350;
      add(near ? 'cobbleEdge' : 'cobble', `M${f(x)} ${f(y)}q${f(2.4)} ${f(-3)} ${f(4.8 + r() * 0.6)} 0`);
    }
  }
  const sl = (y: number) => 489 - 13 * ((y - 231) / 169);
  const sr = (y: number) => 511 + 13 * ((y - 231) / 169);
  add('steps', `M489 231L511 231L524 400L476 400Z`);
  for (let y = 234; y < 400; y += 3.6) if (y < 296 || y > 304) add('stepLine', `M${f(sl(y))} ${f(y)}H${f(sr(y))}`);
  add('landing', `M${f(sl(296))} 296H${f(sr(296))}L${f(sr(304))} 304H${f(sl(304))}Z`);
  add('wallB', `M484.6 231H489L476 400H469.6Z` + `M511 231H515.4L530.4 400H524Z`);
  add('cap', `M484.6 231H486.4L471.6 400H469.6Z` + `M513.6 231H515.4L530.4 400H528.4Z`);

  // The mound: its top follows the foot of the walls, then falls steeply to the city.
  const rim: string[] = [];
  for (let x = 128; x <= 872; x += 12) rim.push(`${f(x)} ${f(base(x) + 3)}`);
  const mound = `M18 400C52 396 72 362 86 318C98 280 110 240 128 ${f(base(128) + 3)}L${rim.join('L')}L872 ${f(base(872) + 3)}C890 240 902 280 914 318C928 362 948 396 982 400Z`;
  // A soft shadow where the walls meet the earth.
  let foot = `M128 ${f(base(128) + 3)}`;
  for (let x = 128; x <= 872; x += 12) foot += `L${f(x)} ${f(base(x) + 3)}`;
  for (let x = 872; x >= 128; x -= 12) foot += `L${f(x)} ${f(base(x) + 9)}`;
  // Rain-cut gullies and tufts of dry grass on the slope (kept off the stone facing).
  let gully = '';
  let grass = '';
  for (let i = 0; i < 110; i++) {
    const x = 70 + r() * 860;
    const y = base(Math.min(872, Math.max(128, x))) + 14 + r() * 140;
    const onStone = y > 226 && x > gl(Math.min(381, y)) - 6 && x < gr(Math.min(381, y)) + 6;
    const edge = x < 128 ? 128 - ((y - 222) / 178) * 110 : x > 872 ? 872 + ((y - 222) / 178) * 110 : -1;
    if (onStone || y > 358 || (x < 128 && x < edge) || (x > 872 && x > edge)) continue;
    if (i % 2) gully += `M${f(x)} ${f(y)}q${f(6 + r() * 6)} ${f(1 + r() * 3)} ${f(14 + r() * 10)} ${f(r() * 3)}`;
    else grass += `M${f(x)} ${f(y)}l-1.6 -4.2M${f(x)} ${f(y)}l0 -5.2M${f(x)} ${f(y)}l1.6 -4.2M${f(x + 3)} ${f(y + 1)}l0.8 -3.6`;
  }
  // The Qaysari bazaar along the foot of the mound: low brick shops with arched fronts, lit at dusk.
  const shopsLit: string[] = ['', ''];
  let xx = 40;
  while (xx < 960) {
    const w = 26 + r() * 22;
    if (xx + w > 448 && xx < 556) { xx = 556; continue; }
    const h = 22 + r() * 12;
    const top = 400 - h;
    add(r() > 0.5 ? 'shopA' : 'shopB', rect(xx, top, w, h));
    add('shopCap', rect(xx, top, w, 1.8));
    const n = Math.max(1, Math.floor(w / 11));
    const aw = 6.4;
    for (let k = 0; k < n; k++) {
      const ax = xx + (w / n) * (k + 0.5) - aw / 2;
      const d = arch(ax, 400 - 13, aw, 13);
      add('shopArch', d);
      if (r() > 0.35) shopsLit[r() > 0.5 ? 0 : 1] += arch(ax + 0.8, 400 - 12, aw - 1.6, 12);
    }
    xx += w + 1;
  }
  return { paths: P, glow, shopsLit, mound, foot, gully, grass };
})();

/** Paint for each merged part of the citadel (warm brick in evening light, timber, stone). */
const CITADEL_PAINT: { key: string; fill?: string; stroke?: string; width?: number; dash?: string; opacity?: number }[] = [
  { key: 'wallC', fill: '#C38B57' },
  { key: 'wallB', fill: '#D6A26A' },
  { key: 'wallA', fill: '#E3B47C' },
  { key: 'cyl', fill: 'url(#cyl)' },
  { key: 'shadeSide', fill: '#5A341C', opacity: 0.28 },
  { key: 'edge', fill: '#5A341C', opacity: 0.22 },
  { key: 'edgeLit', fill: '#FFE7B8', opacity: 0.3 },
  { key: 'course', stroke: '#6B3E1E', width: 0.45, opacity: 0.16 },
  { key: 'frame', fill: '#B27A48' },
  { key: 'glacis', fill: 'url(#glacis)' },
  { key: 'glacisShade', fill: 'url(#glacisShade)' },
  { key: 'cobble', stroke: '#7A5A3A', width: 0.75, opacity: 0.36 },
  { key: 'cobbleEdge', stroke: '#7A5A3A', width: 0.75, opacity: 0.18 },
  { key: 'steps', fill: '#DCC19A' },
  { key: 'stepLine', stroke: '#9A764D', width: 0.9, opacity: 0.7 },
  { key: 'landing', fill: '#E8D0A8' },
  { key: 'butt', fill: '#DDAA72' },
  { key: 'buttShade', fill: '#5A341C', opacity: 0.2 },
  { key: 'pattern', stroke: '#9C6A3E', width: 0.9, opacity: 0.75 },
  { key: 'cap', fill: '#F2CB95' },
  { key: 'capShade', fill: '#6B3E1E', opacity: 0.28 },
  { key: 'shadow', fill: '#3A2213' },
  { key: 'door', fill: '#24150C' },
  { key: 'win', fill: '#4A2C18' },
  { key: 'timber', fill: '#7A4A28' },
  { key: 'timberDark', fill: '#4E2E18' },
  { key: 'timberLit', fill: '#C08A55' },
  { key: 'rail', fill: '#2A1A10' },
  { key: 'shopB', fill: '#8E5E3A' },
  { key: 'shopA', fill: '#A06C44' },
  { key: 'shopCap', fill: '#C4905E' },
  { key: 'shopArch', fill: '#2E1B10' },
];

/** An ornate street lamp like those on the citadel square, on a 100 by 240 box: three lanterns on curled arms. */
const LAMP = (() => {
  const lantern = (cx: number, cy: number) => `M${cx - 7} ${cy - 10}h14l-2 -4h-10z M${cx - 6} ${cy + 9}h12v3h-12z M${cx - 1.2} ${cy - 20}h2.4v6h-2.4z M${cx - 7} ${cy - 10}h1.6v19h-1.6z M${cx + 5.4} ${cy - 10}h1.6v19h-1.6z `;
  return (
    // Base, column and collars.
    'M36 240h28v-6h-4v-14h-20v14h-4z M44 220h12l-2 -150h-8z M42 120h16v5h-16z M42 78h16v5h-16z ' +
    // Curled arms.
    'M50 82c-10 -2 -20 -6 -24 -14l3 -1.5c4 7 12 10 21 12z M50 82c10 -2 20 -6 24 -14l-3 -1.5c-4 7 -12 10 -21 12z ' +
    'M26 68c-4 -1 -6 -5 -3 -8c3 -2 6 1 4 4l-1.6 -0.8c1 -1 0 -2.4 -1.2 -1.6c-1.4 1 -0.4 3 1.4 3.4z ' +
    'M74 68c4 -1 6 -5 3 -8c-3 -2 -6 1 -4 4l1.6 -0.8c-1 -1 0 -2.4 1.2 -1.6c1.4 1 0.4 3 -1.4 3.4z ' +
    'M48.6 70h2.8v-26h-2.8z ' +
    lantern(50, 34) + lantern(24, 58) + lantern(76, 58)
  );
})();
/** The glass of the three lanterns. */
const LAMP_GLASS = [[50, 34], [24, 58], [76, 58]].map(([cx, cy]) => `M${cx! - 5.4} ${cy! - 10}h10.8v19h-10.8z`).join(' ');
/** Paving lines on the square, in perspective, on a 1000 by 200 box. */
const PAVING = (() => {
  let d = '';
  for (let i = 0; i <= 24; i++) { const x = (i / 24) * 1000; d += `M${500 + (x - 500) * 0.35} 0L${500 + (x - 500) * 1.9} 200 `; }
  for (const y of [14, 32, 56, 88, 130, 180]) d += `M0 ${y}H1000 `;
  return d;
})();

/* ---------- Pieces ---------- */

/**
 * A waving flag made of thin vertical slices. Each slice rises and falls a little after the one before
 * (the wave), and darkens or brightens with the slope (the folds catching the light).
 */
function WavingFlag({ width, phase, amp, slices = 30 }: { width: number; phase: Animated.Value; amp: number; slices?: number }) {
  const h = (width * 2) / 3;
  const sw = width / slices;
  const sunSize = h * 0.42;
  const sunLeft = width / 2 - sunSize / 2;
  const steps = 8;
  const inputRange = Array.from({ length: steps + 1 }, (_, j) => j / steps);
  return (
    <View style={{ width, height: h }}>
      {Array.from({ length: slices }, (_, i) => {
        const k = i / (slices - 1);
        const a = amp * (0.12 + 0.88 * k);
        const at = (j: number) => (2 * Math.PI * j) / steps - k * Math.PI * 2.4;
        const y = inputRange.map((_, j) => a * Math.sin(at(j)));
        const dark = inputRange.map((_, j) => Math.max(0, Math.cos(at(j))) * (0.08 + 0.22 * k));
        const light = inputRange.map((_, j) => Math.max(0, -Math.cos(at(j))) * (0.04 + 0.14 * k));
        const left = i * sw;
        const hasSun = left + sw > sunLeft && left < sunLeft + sunSize;
        return (
          <Animated.View key={i} style={{ position: 'absolute', left, top: 0, width: sw + 0.8, height: h, overflow: 'hidden', transform: [{ translateY: phase.interpolate({ inputRange, outputRange: y }) }] }}>
            <View style={{ position: 'absolute', left: -left, top: 0, width, height: h }}>
              <View style={{ height: h / 3, backgroundColor: RED }} />
              <View style={{ height: h / 3, backgroundColor: '#FFFFFF' }} />
              <View style={{ height: h / 3, backgroundColor: GREEN }} />
              {hasSun ? (
                <View style={{ position: 'absolute', left: sunLeft, top: h / 2 - sunSize / 2 }}>
                  <Svg width={sunSize} height={sunSize} viewBox="0 0 24 24"><Path d={SUN} fill={GOLD} /></Svg>
                </View>
              ) : null}
            </View>
            <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: '#000', opacity: phase.interpolate({ inputRange, outputRange: dark }) }]} />
            <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: '#FFF', opacity: phase.interpolate({ inputRange, outputRange: light }) }]} />
          </Animated.View>
        );
      })}
    </View>
  );
}

function Bird({ wing, size }: { wing: Animated.AnimatedInterpolation<number>; size: number }) {
  return (
    <Animated.View style={{ transform: [{ scaleY: wing }] }}>
      <Svg width={size} height={size * 0.5} viewBox="0 0 20 10"><Path d="M0 6 Q5 0 10 6 Q15 0 20 6" stroke="#1B2236" strokeWidth={1.8} fill="none" strokeLinecap="round" /></Svg>
    </Animated.View>
  );
}

/** The KHS wordmark from the logo pack (KHS, then the English and Kurdish names), revealed line by line. */
function Wordmark({ width, reveal }: { width: number; reveal: (i: number) => object }) {
  const h = (width * 176) / 262;
  const parts: [string, string][] = [[WORD_KHS, '#FFFFFF'], [WORD_EN, BRAND.reverseSub], [WORD_KU, BRAND.reverseSub]];
  return (
    <View style={{ width, height: h }} accessibilityRole="image" accessibilityLabel="KHS – Kurdistan Health System">
      {parts.map(([d, fill], i) => (
        <Animated.View key={i} style={[StyleSheet.absoluteFill, reveal(i)]}>
          <Svg width={width} height={h} viewBox="240 12 262 176"><Path d={d} fill={fill} /></Svg>
        </Animated.View>
      ))}
    </View>
  );
}

/** A full-screen layer. */
function Layer({ style, children }: { style?: object; children?: ReactNode }) {
  return <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, style]}>{children}</Animated.View>;
}

/* ---------- The animation ---------- */

export function KurdistanIntro({ firstName, onDone }: { firstName: string; onDone: () => void }) {
  const t = useT();
  const { rtl } = useLang();
  const insets = useSafeAreaInsets();
  const { width: W, height: H } = useWindowDimensions();
  const clock = useRef(new Animated.Value(0)).current;
  const spin = useRef(new Animated.Value(0)).current;
  const wave = useRef(new Animated.Value(0)).current;
  const flap = useRef(new Animated.Value(0)).current;
  const drift = useRef(new Animated.Value(0)).current;
  const done = useRef(false);

  // One continuous picture: the area behind the clock and battery takes the sky's colour instead of a
  // separate green band (Safari tints it from theme-color; the installed app's own strip is hidden).
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    let meta = document.querySelector('meta[name="theme-color"]') as HTMLMetaElement | null;
    if (!meta) { meta = document.createElement('meta'); meta.name = 'theme-color'; document.head.appendChild(meta); }
    const m = meta;
    const before = m.content;
    const strip = document.getElementById('khs-status-bar');
    const bg = document.documentElement.style.backgroundColor;
    if (strip) strip.style.display = 'none';
    const paint = (c: string) => { m.content = c; document.documentElement.style.backgroundColor = c; document.body.style.backgroundColor = c; };
    const steps: [number, string][] = [[0, '#0A1022'], [1800, '#1A2F62'], [3900, '#2C3E7A'], [8000, '#072E1B']];
    const ids = steps.map(([ms, c]) => setTimeout(() => paint(c), ms));
    return () => {
      ids.forEach(clearTimeout);
      m.content = before;
      document.documentElement.style.backgroundColor = bg;
      document.body.style.backgroundColor = '';
      if (strip) strip.style.display = '';
    };
  }, []);

  const finish = () => {
    if (done.current) return;
    done.current = true;
    onDone();
  };

  useEffect(() => {
    const loops = [
      Animated.timing(clock, { toValue: TOTAL, duration: TOTAL, easing: Easing.linear, useNativeDriver: NATIVE }),
      Animated.loop(Animated.timing(spin, { toValue: 1, duration: 30000, easing: Easing.linear, useNativeDriver: NATIVE })),
      Animated.loop(Animated.timing(wave, { toValue: 1, duration: 1700, easing: Easing.linear, useNativeDriver: NATIVE })),
      Animated.loop(Animated.timing(flap, { toValue: 1, duration: 520, easing: Easing.linear, useNativeDriver: NATIVE })),
      Animated.loop(Animated.timing(drift, { toValue: 1, duration: 14000, easing: Easing.linear, useNativeDriver: NATIVE })),
    ];
    loops.forEach((l) => l.start());
    // When the animation ends it moves on by itself; Skip moves on sooner.
    const id = setTimeout(finish, TOTAL);
    return () => { loops.forEach((l) => l.stop()); clearTimeout(id); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const ease = Easing.out(Easing.cubic);
  const at = (t0: number, t1: number, from: number, to: number, easing = ease) =>
    clock.interpolate({ inputRange: [t0, t1], outputRange: [from, to], extrapolate: 'clamp', easing });
  const lin = (t0: number, t1: number, from: number, to: number) => at(t0, t1, from, to, Easing.linear);
  const window4 = (a: number, b: number, c: number, d: number, peak = 1) =>
    clock.interpolate({ inputRange: [a, b, c, d], outputRange: [0, peak, peak, 0], extrapolate: 'clamp' });
  const textIn = (t0: number, t1?: number) => ({
    opacity: t1 ? window4(t0, t0 + 900, t1 - 500, t1) : at(t0, t0 + 900, 0, 1),
    transform: [{ translateY: at(t0, t0 + 1100, 16, 0) }],
  });
  const spinDeg = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  const wing = flap.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, -0.35, 1] });

  const wide = W >= 768;
  const big = wide ? 1.4 : 1;
  const short = Math.min(W, H);
  const shadow = { textShadowColor: 'rgba(0,0,0,.35)', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 14 };
  const textTop = insets.top + Math.max(96, H * 0.16);

  // Scene sizes.
  const mountH = H * 0.56;
  const sunSize = Math.min(short * 0.36, 300);
  const citadelW = Math.min(W * (wide ? 0.8 : 1.9), 1150);
  const citadelH = (citadelW * 400) / 1000;
  const groundH = H * 0.2;
  const lampW = Math.min(short * (wide ? 0.24 : 0.19), 130);
  // Scene 3: the symbol's centre and size, the ribbons, the flash and the beams.
  const S = Math.min(short * 0.42, 220);
  const cy = Math.max(insets.top + 110 + S / 2, H * 0.36);
  const ribbonH = Math.min(H * 0.045, 34);
  const ribbonGap = ribbonH * 0.45;
  const flash = short * 1.5;
  const halo = S * 3.2;
  const beam = Math.hypot(W, H) * 1.3;

  const birds = useMemo(() => [
    { y: 0.3, s: 18, t0: 900, d: 4200, dy: -16 },
    { y: 0.34, s: 14, t0: 1100, d: 4400, dy: -10 },
    { y: 0.27, s: 12, t0: 1300, d: 4000, dy: -20 },
    { y: 0.32, s: 10, t0: 1500, d: 4600, dy: -8 },
  ], []);
  const burst = useMemo(() => {
    const r = rng(77);
    return Array.from({ length: 40 }, (_, i) => {
      const ang = (i / 40) * Math.PI * 2 + r() * 0.3;
      const dist = short * (0.22 + r() * 0.42);
      return { x: Math.cos(ang) * dist, y: Math.sin(ang) * dist + r() * 40, s: 2 + r() * 4, d: 1300 + r() * 1300, c: r() > 0.3 ? '#FFD86B' : '#FFFFFF' };
    });
  }, [short]);

  const sceneOpacity = (i: number) => {
    const s = SHOTS[i]!;
    if (i === 0) return clock.interpolate({ inputRange: [0, 600, s.to, s.to + 1], outputRange: [0, 1, 1, 0], extrapolate: 'clamp' });
    if (i === SHOTS.length - 1) return lin(s.from, s.from + FADE, 0, 1);
    return clock.interpolate({ inputRange: [s.from, s.from + FADE, s.to, s.to + 1], outputRange: [0, 1, 1, 0], extrapolate: 'clamp' });
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#070B1A', overflow: 'hidden' }}>
      {/* ---------- 1. Dawn over the mountains ---------- */}
      <Layer style={{ opacity: sceneOpacity(0), transform: [{ scale: lin(0, 4700, 1, 1.07) }] }}>
        <LinearGradient colors={['#070B1A', '#16213F', '#3A3560']} locations={[0, 0.55, 1]} style={StyleSheet.absoluteFill} />
        <Layer style={{ opacity: at(200, 3400, 0, 1, Easing.inOut(Easing.quad)) }}>
          <LinearGradient colors={['#1F3B73', '#6A5E9E', '#F2925A', '#FFD38A']} locations={[0, 0.42, 0.74, 0.92]} style={StyleSheet.absoluteFill} />
        </Layer>
        {/* Stars fade as the sky lightens. */}
        <Layer style={{ opacity: at(300, 2800, 1, 0, Easing.in(Easing.quad)) }}>
          {STARS.map((s, i) => (
            <View key={i} style={{ position: 'absolute', left: s.x * W, top: s.y * H, width: s.s, height: s.s, borderRadius: s.s, backgroundColor: '#FFFFFF', opacity: s.o }} />
          ))}
        </Layer>
        {/* The sun rises behind the ridges, with a soft glow and the 21 rays turning slowly. */}
        <Animated.View style={{ position: 'absolute', left: W / 2 - sunSize * 1.5, top: H - mountH - sunSize * 0.9, width: sunSize * 3, height: sunSize * 3, alignItems: 'center', justifyContent: 'center', transform: [{ translateY: at(200, 3900, sunSize * 1.1, 0) }] }}>
          <Svg width={sunSize * 3} height={sunSize * 3} viewBox="0 0 300 300" style={StyleSheet.absoluteFill}>
            <Defs>
              <RadialGradient id="glow" cx="50%" cy="50%" r="50%"><Stop offset="0" stopColor="#FFE7A3" stopOpacity="0.9" /><Stop offset="0.35" stopColor="#FFB45C" stopOpacity="0.35" /><Stop offset="1" stopColor="#FF8A3D" stopOpacity="0" /></RadialGradient>
              <RadialGradient id="disc" cx="45%" cy="40%" r="60%"><Stop offset="0" stopColor="#FFF6D6" /><Stop offset="0.6" stopColor="#FFD36B" /><Stop offset="1" stopColor="#FDB913" /></RadialGradient>
            </Defs>
            <Circle cx={150} cy={150} r={150} fill="url(#glow)" />
            <Circle cx={150} cy={150} r={34} fill="url(#disc)" />
          </Svg>
          <Animated.View style={{ opacity: 0.35, transform: [{ rotate: spinDeg }] }}>
            <Svg width={sunSize * 1.15} height={sunSize * 1.15} viewBox="0 0 24 24"><Path d={SUN} fill="#FFE29A" /></Svg>
          </Animated.View>
        </Animated.View>
        {/* Five ridges, far to near; nearer ones move more as the camera pushes in. */}
        {MOUNTAINS.map((m, i) => (
          <Animated.View key={i} style={{ position: 'absolute', left: -W * 0.06, right: -W * 0.06, bottom: 0, height: mountH, transform: [{ translateY: lin(0, 4700, i * 4, -i * 6) }, { scale: lin(0, 4700, 1, 1 + i * 0.025) }] }}>
            <Svg width="100%" height="100%" viewBox="0 0 1000 400" preserveAspectRatio="none">
              <Defs>
                <SvgLinear id={`m${i}`} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={m.top} /><Stop offset="1" stopColor={m.bottom} /></SvgLinear>
              </Defs>
              <Path d={m.fill} fill={`url(#m${i})`} />
              {m.rim ? <Path d={m.line} stroke="#FFC98E" strokeOpacity={m.rim} strokeWidth={1.4} fill="none" /> : null}
            </Svg>
          </Animated.View>
        ))}
        {/* Mist lying between the ridges: soft on every edge, breathing slowly. */}
        <Animated.View style={{ position: 'absolute', left: 0, right: 0, bottom: mountH * 0.26, height: mountH * 0.3, opacity: drift.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.22, 0.36, 0.22] }) }}>
          <Svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
            <Defs><RadialGradient id="mist" cx="50%" cy="50%" rx="60%" ry="50%"><Stop offset="0" stopColor="#FFE9DA" stopOpacity="0.9" /><Stop offset="1" stopColor="#FFE9DA" stopOpacity="0" /></RadialGradient></Defs>
            <Rect x={-20} y={0} width={140} height={100} fill="url(#mist)" />
          </Svg>
        </Animated.View>
        {/* Birds crossing the dawn sky. */}
        {birds.map((b, i) => (
          <Animated.View key={i} style={{ position: 'absolute', left: 0, top: H * b.y, transform: [{ translateX: lin(b.t0, b.t0 + b.d, rtl ? W + 40 : -40, rtl ? -40 : W + 40) }, { translateY: lin(b.t0, b.t0 + b.d, 0, b.dy) }] }}>
            <Bird wing={wing} size={b.s} />
          </Animated.View>
        ))}
      </Layer>

      {/* ---------- 2. Erbil Citadel at golden hour ---------- */}
      <Layer style={{ opacity: sceneOpacity(1), transform: [{ scale: lin(3900, 8300, 1.1, 1) }] }}>
        <LinearGradient colors={['#2C3E7A', '#B35E6C', '#F59A55', '#FFD08A']} locations={[0, 0.38, 0.7, 0.9]} style={StyleSheet.absoluteFill} />
        {/* A low evening sun behind the city. */}
        <Animated.View style={{ position: 'absolute', left: W * 0.66 - sunSize, top: H - groundH - citadelH * 0.95 - sunSize, width: sunSize * 2, height: sunSize * 2, transform: [{ translateY: lin(3900, 8300, -10, 26) }] }}>
          <Svg width="100%" height="100%" viewBox="0 0 200 200">
            <Defs>
              <RadialGradient id="eg" cx="50%" cy="50%" r="50%"><Stop offset="0" stopColor="#FFF0C2" stopOpacity="1" /><Stop offset="0.22" stopColor="#FFD27A" stopOpacity="0.9" /><Stop offset="0.5" stopColor="#FFA857" stopOpacity="0.25" /><Stop offset="1" stopColor="#FF8A3D" stopOpacity="0" /></RadialGradient>
            </Defs>
            <Circle cx={100} cy={100} r={100} fill="url(#eg)" />
          </Svg>
        </Animated.View>
        {/* The city behind, in the haze. */}
        <Animated.View style={{ position: 'absolute', left: -W * 0.1, right: -W * 0.1, bottom: groundH + citadelH * 0.18, height: Math.max(90, citadelH * 0.62), opacity: 0.55, transform: [{ translateX: lin(3900, 8300, -12, 12) }] }}>
          <Svg width="100%" height="100%" viewBox="0 0 1000 200" preserveAspectRatio="xMidYMax slice"><Path d={CITY} fill="#8E4F63" /></Svg>
        </Animated.View>
        {/* The square below the citadel, paved, catching the last light. */}
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: groundH + 4 }}>
          <LinearGradient colors={['#7A4A30', '#4A2C20', '#24160F']} locations={[0, 0.45, 1]} style={StyleSheet.absoluteFill} />
          <Svg width="100%" height="100%" viewBox="0 0 1000 200" preserveAspectRatio="none" style={{ opacity: 0.22 }}>
            <Path d={PAVING} stroke="#E8B47A" strokeWidth={1} fill="none" />
          </Svg>
        </View>
        {/* The citadel. */}
        <Animated.View style={{ position: 'absolute', left: (W - citadelW) / 2, bottom: groundH - 2, width: citadelW, height: citadelH, transform: [{ translateY: at(3900, 5200, 30, 0) }] }}>
          <Svg width={citadelW} height={citadelH} viewBox="0 0 1000 400">
            <Defs>
              <SvgLinear id="mound" x1="0" y1="0.5" x2="0" y2="1"><Stop offset="0" stopColor="#D9A872" /><Stop offset="0.5" stopColor="#BA8150" /><Stop offset="1" stopColor="#7E4D2E" /></SvgLinear>
              <SvgLinear id="cyl" x1="0" y1="0" x2="1" y2="0"><Stop offset="0" stopColor="#B98250" /><Stop offset="0.55" stopColor="#F0C48C" /><Stop offset="1" stopColor="#E3B47C" /></SvgLinear>
              <SvgLinear id="glacis" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#D8BA90" /><Stop offset="0.6" stopColor="#C29C6E" /><Stop offset="1" stopColor="#A47A50" /></SvgLinear>
              <SvgLinear id="glacisShade" x1="0" y1="0" x2="1" y2="0"><Stop offset="0" stopColor="#5A341C" stopOpacity="0.32" /><Stop offset="0.5" stopColor="#5A341C" stopOpacity="0" /><Stop offset="0.85" stopColor="#FFE2B0" stopOpacity="0.1" /><Stop offset="1" stopColor="#5A341C" stopOpacity="0.12" /></SvgLinear>
            </Defs>
            <Path d={CITADEL.mound} fill="url(#mound)" />
            <Path d={CITADEL.gully} stroke="#5A341C" strokeWidth={1} fill="none" opacity={0.3} strokeLinecap="round" />
            <Path d={CITADEL.grass} stroke="#8A7436" strokeWidth={1} fill="none" opacity={0.85} strokeLinecap="round" />
            <Path d={CITADEL.foot} fill="#4A2A16" opacity={0.25} />
            {CITADEL_PAINT.map((p) => CITADEL.paths[p.key] ? (
              <Path key={p.key} d={CITADEL.paths[p.key]} fill={p.fill ?? 'none'} stroke={p.stroke} strokeWidth={p.width} strokeDasharray={p.dash} opacity={p.opacity} />
            ) : null)}
            {/* The flag mast on the gate. */}
            <Rect x={651.9} y={14} width={2.2} height={72} fill="#EFE3CC" />
            <Circle cx={653} cy={13} r={2.2} fill="#F2CB95" />
          </Svg>
          {/* Windows lighting up as evening falls, in four waves. */}
          {CITADEL.glow.map((d, k) => (
            <Animated.View key={k} pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: at(5300 + k * 650, 6000 + k * 650, 0, 1) }]}>
              <Svg width={citadelW} height={citadelH} viewBox="0 0 1000 400"><Path d={d} fill="#FFD27A" /></Svg>
            </Animated.View>
          ))}
          {CITADEL.shopsLit.map((d, k) => (
            <Animated.View key={`s${k}`} pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: at(5000 + k * 900, 5700 + k * 900, 0, 1) }]}>
              <Svg width={citadelW} height={citadelH} viewBox="0 0 1000 400"><Path d={d} fill="#FFC870" /></Svg>
            </Animated.View>
          ))}
          {/* The flag. */}
          <View style={{ position: 'absolute', left: (654.3 / 1000) * citadelW, top: (15 / 400) * citadelH }}>
            <WavingFlag width={citadelW * 0.07} phase={wave} amp={citadelW * 0.004} slices={10} />
          </View>
        </Animated.View>
        {/* Ornate street lamps on the square, lit as evening falls. */}
        {[0, 1].map((side) => (
          <View key={side} pointerEvents="none" style={{ position: 'absolute', bottom: groundH * 0.08, [side ? 'right' : 'left']: W * (wide ? 0.06 : 0.02), width: lampW, height: lampW * 2.4, transform: [{ scaleX: side ? -1 : 1 }] }}>
            <Animated.View style={[StyleSheet.absoluteFill, { opacity: at(5000, 6000, 0, 1) }]}>
              <Svg width="100%" height="100%" viewBox="0 0 100 240">
                <Defs>
                  <RadialGradient id={`lh${side}`} cx="50%" cy="50%" r="50%"><Stop offset="0" stopColor="#FFE3A3" stopOpacity="0.9" /><Stop offset="0.35" stopColor="#FFC56B" stopOpacity="0.35" /><Stop offset="1" stopColor="#FF9F43" stopOpacity="0" /></RadialGradient>
                </Defs>
                {[[50, 34], [24, 58], [76, 58]].map(([cx, cy]) => <Circle key={cx} cx={cx} cy={cy} r={22} fill={`url(#lh${side})`} />)}
              </Svg>
            </Animated.View>
            <Svg width="100%" height="100%" viewBox="0 0 100 240" style={StyleSheet.absoluteFill}>
              <Path d={LAMP} fill="#1C120D" />
            </Svg>
            <Animated.View style={[StyleSheet.absoluteFill, { opacity: at(5000, 6000, 0, 1) }]}>
              <Svg width="100%" height="100%" viewBox="0 0 100 240"><Path d={LAMP_GLASS} fill="#FFD891" /></Svg>
            </Animated.View>
          </View>
        ))}
        {/* Birds heading home. */}
        {birds.slice(0, 3).map((b, i) => (
          <Animated.View key={i} style={{ position: 'absolute', left: 0, top: H * (b.y - 0.05), transform: [{ translateX: lin(4400 + i * 300, 8400 + i * 300, rtl ? -40 : W + 40, rtl ? W + 40 : -40) }] }}>
            <Bird wing={wing} size={b.s * 0.85} />
          </Animated.View>
        ))}
      </Layer>

      {/* ---------- 3. The flag's colours become light, then the KHS symbol bursts out of it ---------- */}
      <Layer style={{ opacity: sceneOpacity(2) }}>
        <LinearGradient colors={['#04160C', '#0B4A2B', '#0F7B42']} locations={[0, 0.55, 1]} style={StyleSheet.absoluteFill} />
        {/* Darkness before the burst; it lifts as the light breaks. */}
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: '#020A06', opacity: at(9450, 10300, 0.62, 0) }]} />
        {/* Slow beams of sunlight turning behind the symbol. */}
        <Animated.View style={{ position: 'absolute', left: W / 2 - beam / 2, top: cy - beam / 2, width: beam, height: beam, opacity: at(9550, 10700, 0, 0.55), transform: [{ rotate: spinDeg }] }}>
          <Svg width={beam} height={beam} viewBox="-100 -100 200 200">
            <Defs>
              <RadialGradient id="bm" cx="0" cy="0" r="100" gradientUnits="userSpaceOnUse">
                <Stop offset="0" stopColor="#FFE08A" stopOpacity="0.55" /><Stop offset="0.5" stopColor="#FDB913" stopOpacity="0.12" /><Stop offset="1" stopColor="#FDB913" stopOpacity="0" />
              </RadialGradient>
            </Defs>
            {BEAMS.map((d, i) => <Path key={i} d={d} fill="url(#bm)" />)}
          </Svg>
        </Animated.View>
        {/* Soft gold halo. */}
        <Animated.View style={{ position: 'absolute', left: W / 2 - halo / 2, top: cy - halo / 2, width: halo, height: halo, opacity: at(9500, 10200, 0, 1) }}>
          <Svg width={halo} height={halo} viewBox="0 0 100 100">
            <Defs><RadialGradient id="hl" cx="50%" cy="50%" r="50%"><Stop offset="0" stopColor="#FDB913" stopOpacity="0.38" /><Stop offset="0.45" stopColor="#FDB913" stopOpacity="0.1" /><Stop offset="1" stopColor="#FDB913" stopOpacity="0" /></RadialGradient></Defs>
            <Circle cx={50} cy={50} r={50} fill="url(#hl)" />
          </Svg>
        </Animated.View>

        {/* Three ribbons of light in the flag's colours rush in, then fold into one point. */}
        <Animated.View style={{ position: 'absolute', left: 0, right: 0, top: cy - ribbonH * 1.5 - ribbonGap, opacity: at(9480, 9560, 1, 0), transform: [{ scaleY: at(9020, 9300, 1, 0.03, Easing.in(Easing.cubic)) }, { scaleX: at(9260, 9500, 1, 0, Easing.in(Easing.cubic)) }] }}>
          {RIBBONS.map((c, i) => (
            <Animated.View key={c} style={{ height: ribbonH, marginTop: i ? ribbonGap : 0, transform: [{ translateX: at(7950 + i * 130, 8700 + i * 130, (i % 2 ? 1 : -1) * W * 1.3, 0, Easing.out(Easing.exp)) }] }}>
              <LinearGradient colors={['rgba(255,255,255,0)', c, c, '#FFFFFF', c, 'rgba(255,255,255,0)']} locations={[0, 0.16, 0.45, 0.5, 0.55, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                style={{ flex: 1, borderRadius: ribbonH / 2, opacity: 0.95 }} />
              {/* The bright edge racing across each ribbon. */}
              <Animated.View style={{ position: 'absolute', top: 0, bottom: 0, width: W * 0.35, left: 0, transform: [{ translateX: lin(8500 + i * 90, 9050 + i * 90, -W * 0.4, W * 1.05) }] }}>
                <LinearGradient colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.85)', 'rgba(255,255,255,0)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ flex: 1, borderRadius: ribbonH / 2 }} />
              </Animated.View>
            </Animated.View>
          ))}
        </Animated.View>

        {/* The point of light, then the flash. */}
        <Animated.View style={{ position: 'absolute', left: W / 2 - flash / 2, top: cy - flash / 2, width: flash, height: flash, opacity: window4(9300, 9500, 9560, 10200), transform: [{ scale: at(9300, 9700, 0.04, 1, Easing.out(Easing.cubic)) }] }}>
          <Svg width={flash} height={flash} viewBox="0 0 100 100">
            <Defs><RadialGradient id="fl" cx="50%" cy="50%" r="50%"><Stop offset="0" stopColor="#FFFFFF" stopOpacity="1" /><Stop offset="0.18" stopColor="#FFF4C8" stopOpacity="0.9" /><Stop offset="0.45" stopColor="#FDB913" stopOpacity="0.35" /><Stop offset="1" stopColor="#FDB913" stopOpacity="0" /></RadialGradient></Defs>
            <Circle cx={50} cy={50} r={50} fill="url(#fl)" />
          </Svg>
        </Animated.View>
        {/* Shockwaves. */}
        {[0, 1].map((i) => (
          <Animated.View key={i} style={{ position: 'absolute', left: W / 2 - S / 2, top: cy - S / 2, width: S, height: S, borderRadius: S / 2, borderWidth: i ? 1.5 : 3, borderColor: i ? 'rgba(255,255,255,0.9)' : GOLD,
            opacity: clock.interpolate({ inputRange: [9519 + i * 160, 9520 + i * 160, 10500 + i * 160], outputRange: [0, 0.95, 0], extrapolate: 'clamp' }), transform: [{ scale: at(9520 + i * 160, 10500 + i * 160, 0.45, 3.4, Easing.out(Easing.cubic)) }] }} />
        ))}
        {/* Gold sparks thrown out by the burst. */}
        {burst.map((p, i) => (
          <Animated.View key={i} style={{ position: 'absolute', left: W / 2 - p.s / 2, top: cy - p.s / 2, width: p.s, height: p.s, borderRadius: p.s, backgroundColor: p.c,
            opacity: window4(9520, 9600, 9520 + p.d * 0.55, 9520 + p.d, 1),
            transform: [{ translateX: at(9520, 9520 + p.d, 0, p.x, Easing.out(Easing.cubic)) }, { translateY: at(9520, 9520 + p.d, 0, p.y, Easing.out(Easing.quad)) }] }} />
        ))}

        {/* The KHS symbol: rays shoot out one by one around the sun, the disc and the plus land. */}
        <Animated.View style={{ position: 'absolute', left: W / 2 - S / 2, top: cy - S / 2, width: S, height: S, transform: [{ scale: lin(9500, TOTAL, 0.97, 1.03) }] }}>
          {RAY_LIST.map((d, i) => (
            <Animated.View key={i} style={[StyleSheet.absoluteFill, { opacity: at(9560 + i * 34, 9760 + i * 34, 0, 1), transform: [{ scale: at(9560 + i * 34, 10060 + i * 34, 0.35, 1, Easing.out(Easing.back(2.2))) }] }]}>
              <Svg width={S} height={S} viewBox="0 0 200 200"><Path d={d} fill={GOLD} /></Svg>
            </Animated.View>
          ))}
          <Animated.View style={[StyleSheet.absoluteFill, { opacity: at(9480, 9620, 0, 1), transform: [{ scale: at(9480, 9950, 0.2, 1, Easing.out(Easing.back(1.8))) }] }]}>
            <Svg width={S} height={S} viewBox="0 0 200 200"><Circle cx={100} cy={100} r={54} fill={GOLD} /></Svg>
          </Animated.View>
          <Animated.View style={[StyleSheet.absoluteFill, { opacity: at(9800, 9950, 0, 1), transform: [{ scale: at(9800, 10250, 0.3, 1, Easing.out(Easing.back(2.4))) }] }]}>
            <Svg width={S} height={S} viewBox="0 0 200 200"><Path d={PLUS} fill={BRAND.forest} /></Svg>
          </Animated.View>
          {/* A shine sweeping across the sun. */}
          <View style={{ position: 'absolute', left: S * 0.23, top: S * 0.23, width: S * 0.54, height: S * 0.54, borderRadius: S * 0.27, overflow: 'hidden' }}>
            <Animated.View style={{ position: 'absolute', top: -S * 0.2, width: S * 0.22, height: S * 0.94, transform: [{ translateX: at(10500, 11150, -S * 0.3, S * 0.75, Easing.inOut(Easing.cubic)) }, { rotate: '20deg' }] }}>
              <LinearGradient colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.75)', 'rgba(255,255,255,0)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ flex: 1 }} />
            </Animated.View>
          </View>
        </Animated.View>

        {/* The wordmark and the slogan. */}
        <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: cy + S / 2 + 26 * big, alignItems: 'center', paddingHorizontal: 28 }}>
          <Wordmark width={210 * big} reveal={(i) => ({ opacity: at(10250 + i * 200, 10850 + i * 200, 0, 1), transform: [{ translateY: at(10250 + i * 200, 10950 + i * 200, 20, 0) }] })} />
          <Animated.View style={[{ marginTop: 24 * big, alignItems: 'center' }, textIn(11000)]}>
            <Animated.View style={{ width: 56, height: 3, borderRadius: 2, backgroundColor: GOLD, marginBottom: 14, transform: [{ scaleX: at(11000, 11700, 0, 1) }] }} />
            <Text variant="h2" color={colors.white} align="center" style={[{ fontSize: 22 * big, lineHeight: 32 * big }, shadow]}>{t('brand.slogan')}</Text>
          </Animated.View>
        </View>
      </Layer>

      {/* ---------- Words for scenes 1 and 2, high in the sky ---------- */}
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: textTop, alignItems: 'center', paddingHorizontal: 28, gap: 10 }}>
        <Animated.View style={textIn(800, 3900)}>
          <Text variant="display" color={colors.white} align="center" style={[{ fontSize: 34 * big, lineHeight: 44 * big }, shadow]}>
            {firstName ? t('intro.hello', { name: firstName }) : t('intro.helloNoName')}
          </Text>
        </Animated.View>
        <Animated.View style={textIn(1500, 3900)}>
          <Text variant="title" color="rgba(255,255,255,.92)" align="center" style={[{ fontSize: 17 * big, lineHeight: 26 * big }, shadow]}>{t('intro.mountains')}</Text>
        </Animated.View>
      </View>
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: textTop, alignItems: 'center', paddingHorizontal: 28, gap: 10 }}>
        <Animated.View style={textIn(4600, 7900)}>
          <Text variant="display" color={colors.white} align="center" style={[{ fontSize: 34 * big, lineHeight: 44 * big }, shadow]}>{t('intro.citadel')}</Text>
        </Animated.View>
        <Animated.View style={[{ alignItems: 'center', gap: 12 }, textIn(5100, 7900)]}>
          <View style={{ width: 44, height: 3, borderRadius: 2, backgroundColor: GOLD }} />
          <Text variant="title" color="rgba(255,255,255,.92)" align="center" style={[{ fontSize: 16 * big, lineHeight: 24 * big }, shadow]}>{t('intro.citadelNote')}</Text>
        </Animated.View>
      </View>

      {/* ---------- Top: progress and Skip ---------- */}
      <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, top: insets.top + 12, paddingHorizontal: wide ? 56 : 16, gap: 14 }}>
        <View pointerEvents="none" style={{ height: 3, borderRadius: 2, maxWidth: 520, width: '100%', alignSelf: 'center', backgroundColor: 'rgba(255,255,255,.3)', overflow: 'hidden' }}>
          <Animated.View style={{ height: 3, width: '100%', backgroundColor: colors.white, transformOrigin: rtl ? 'right' : 'left', transform: [{ scaleX: lin(0, TOTAL, 0, 1) }] } as object} />
        </View>
        <Pressable onPress={finish} accessibilityRole="button" accessibilityLabel={t('intro.skip')}
          style={({ pressed }) => ({ alignSelf: 'flex-end', flexDirection: 'row', alignItems: 'center', gap: 6, height: 38, paddingHorizontal: 16, borderRadius: 19, backgroundColor: pressed ? 'rgba(0,0,0,.5)' : 'rgba(0,0,0,.28)', borderWidth: 1, borderColor: 'rgba(255,255,255,.35)' })}>
          <Text variant="smallStrong" color={colors.white}>{t('intro.skip')}</Text>
          <Icon name="forward" size={16} color={colors.white} strokeWidth={2.6} />
        </Pressable>
      </View>
    </View>
  );
}
