// Builds timeline.json from content.json, the screen recordings (rec/*/index.json) and the
// narration lengths (audio/parts.json if the recordings exist, otherwise an estimate).
// Usage: node timing.js            -> timeline.json + a short report
const fs = require('fs');
const path = require('path');
const DIR = __dirname;
const content = JSON.parse(fs.readFileSync(path.join(DIR, 'content.json'), 'utf8'));
const FPS = content.fps;
const GAP = 0.45;      // silence between two parts in one scene
const XF = 0.5;        // crossfade between scenes
const WPS = 2.0;       // estimated Sorani reading pace (words per second)

let audio = {};
const audioFile = path.join(DIR, 'audio', 'parts.json');
if (fs.existsSync(audioFile)) audio = JSON.parse(fs.readFileSync(audioFile, 'utf8'));
const estimate = (text) => text.split(/\s+/).filter(Boolean).length / WPS + 0.3;

const warnings = [];
const timeline = { fps: FPS, width: 1920, height: 1080, scenes: [], parts: [], captions: [], contact: content.contact, voiced: false };
let t = 0;
for (const sc of content.scenes) {
  const S = { ...sc, start: t, parts: [] };
  let cursor = t + sc.lead;
  for (const id of sc.parts) {
    const text = content.parts[id];
    const a = audio[id];
    const dur = a ? a.duration : estimate(text);
    const P = { id, text, start: cursor, end: cursor + dur, dur, file: a ? a.file : null, scene: sc.id };
    S.parts.push(P);
    timeline.parts.push(P);
    cursor = P.end + GAP;
  }
  S.end = cursor - GAP + sc.tail;
  timeline.scenes.push(S);
  t = S.end - XF;
}
timeline.duration = timeline.scenes[timeline.scenes.length - 1].end;
timeline.voiced = timeline.parts.every((p) => p.file);

// ---- cue lookup: the moment the narrator reaches a phrase ------------------------------------
function cueTime(S, cue) {
  if (typeof cue === 'number') return cue;
  let m = /^@part([+-][\d.]+)?$/.exec(cue);
  if (m) return S.parts[0].start + (m[1] ? parseFloat(m[1]) : 0);
  m = /^(.*?)([+-][\d.]+)?$/.exec(cue);
  const phrase = m[1];
  const off = m[2] ? parseFloat(m[2]) : 0;
  for (const P of S.parts) {
    const i = P.text.indexOf(phrase);
    if (i >= 0) return P.start + P.dur * (i / P.text.length) + off;
  }
  warnings.push(`${S.id}: cue not found: "${phrase}"`);
  return S.parts[0].start;
}

// ---- app scenes: map output time -> recording time so each tap lands on its phrase ----------
for (const S of timeline.scenes) {
  if (S.type !== 'app') continue;
  const rec = JSON.parse(fs.readFileSync(path.join(DIR, 'rec', S.rec, 'index.json'), 'utf8'));
  const mark = (name) => rec.marks.find((m) => m.name === name) || (warnings.push(`${S.id}: no mark ${name}`), rec.marks[0]);
  const endMark = rec.marks.find((m) => m.name === 'end');
  const beats = S.beats.map((b) => ({ ...b, T: cueTime(S, b.cue), R: mark(b.mark).t }));
  // Segments between consecutive beats; last one runs to the scene end / recording end.
  const segs = [];
  for (let i = 0; i < beats.length; i++) {
    const T0 = beats[i].T, R0 = beats[i].R;
    const T1 = i + 1 < beats.length ? beats[i + 1].T : S.end;
    const R1 = i + 1 < beats.length ? beats[i + 1].R : endMark.t;
    const o = T1 - T0, r = R1 - R0;
    const speed = o >= r ? 1 : r / o;
    if (speed > 2.2) warnings.push(`${S.id}: segment after "${beats[i].mark}" plays at ${speed.toFixed(2)}x`);
    segs.push({ T0, T1, R0, R1, speed });
  }
  const lead = { T1: beats[0].T, R1: beats[0].R };
  S.rec = { id: rec.id, device: rec.device, viewport: rec.viewport, dsf: rec.dsf, frames: rec.frames, segs, lead };
  S.beatTimes = Object.fromEntries(beats.map((b) => [b.mark, b.T]));
  const rt = (x) => {
    if (x < lead.T1) return Math.max(0, lead.R1 - (lead.T1 - x));
    for (const g of segs) if (x < g.T1 || g === segs[segs.length - 1]) {
      const d = x - g.T0;
      return g.speed === 1 ? g.R0 + Math.min(d, g.R1 - g.R0 - 0.001) : g.R0 + d * g.speed;
    }
    return endMark.t;
  };
  const firstOutAt = (r) => { for (let x = S.start; x <= S.end; x += 1 / FPS) if (rt(x) >= r) return x; return S.end; };
  const timeOf = (spec) => {
    let m = /^beat:([\w-]+)([+-][\d.]+)?$/.exec(spec);
    if (m) return S.beatTimes[m[1]] + (m[2] ? parseFloat(m[2]) : 0);
    m = /^note:([\w-]+)([+-][\d.]+)?$/.exec(spec);
    if (m) return firstOutAt(mark(m[1]).t) + (m[2] ? parseFloat(m[2]) : 0);
    m = /^end-([\d.]+)$/.exec(spec);
    if (m) return S.end - parseFloat(m[1]);
    return cueTime(S, spec);
  };
  S.zoomsT = (S.zooms || []).map((z) => {
    let cx = z.cx, cy = z.cy;
    if (cx == null) {
      const b = mark(z.box).box;
      cx = b.x + b.width / 2 + (z.dx || 0);
      cy = b.y + b.height / 2 + (z.dy || 0);
    }
    return { cx, cy, scale: z.scale, from: timeOf(z.from), to: timeOf(z.to) };
  });
  S.tapsT = (rec.taps || []).map((tp) => ({ t: firstOutAt(tp.t), x: tp.x, y: tp.y })).filter((tp) => tp.t > S.start && tp.t < S.end);
}

// ---- cue times for every animated element ----------------------------------------------------
for (const S of timeline.scenes) {
  const c = (cue, delay = 0) => cueTime(S, cue) + delay;
  if (S.cards) S.cards = S.cards.map((k) => ({ ...k, t: c(k.cue) }));
  if (S.nodes) S.nodes = S.nodes.map((k) => ({ ...k, t: c(k.cue, k.delay || 0) }));
  if (S.chips) S.chips = S.chips.map((k) => ({ ...k, t: c(k.cue) }));
  if (S.title2cue) S.title2t = c(S.title2cue);
  if (S.type === 'plan') {
    S.phasesT = c(S.phasesCue);
    S.facts = S.facts.map((k) => ({ ...k, t: c(k.cue) }));
    S.pilotT = c(S.pilotCue);
    S.asksTitleT = c(S.asksTitleCue);
    S.asks = S.asks.map((k) => ({ ...k, t: c(k.cue) }));
    S.notes = S.notes.map((k) => ({ ...k, t: c(k.cue) }));
  }
}

// ---- captions: each part split into readable chunks, timed by length -------------------------
const MAX = 62;
function chunks(text) {
  // Split into clauses at punctuation, then pack clauses into chunks of at most MAX characters.
  // Keep the abbreviation "د." (doctor) attached to the name that follows it.
  const safe = text.replace(/(^|\s)د\. /g, '$1د\u2024 ');
  const clauses = safe.match(/[^.،:؛]+[.،:؛]?/g).map((x) => x.trim().replace(/\u2024/g, '.')).filter(Boolean);
  const pieces = [];
  for (const cl of clauses) {
    if (cl.length <= MAX) { pieces.push(cl); continue; }
    const words = cl.split(/\s+/), n = Math.ceil(cl.length / MAX), per = Math.ceil(words.length / n);
    for (let i = 0; i < words.length; i += per) pieces.push(words.slice(i, i + per).join(' '));
  }
  const out = [];
  for (const pc of pieces) {
    const last = out[out.length - 1];
    if (last && (last + ' ' + pc).length <= MAX && !/\.$/.test(last)) out[out.length - 1] = last + ' ' + pc;
    else out.push(pc);
  }
  return out;
}
for (const P of timeline.parts) {
  const cs = chunks(P.text);
  const total = cs.reduce((a, s) => a + s.length, 0);
  let t0 = P.start;
  cs.forEach((s, i) => {
    const d = P.dur * (s.length / total);
    timeline.captions.push({ text: s, start: t0, end: i === cs.length - 1 ? P.end + 0.25 : t0 + d, part: P.id });
    t0 += d;
  });
}

fs.writeFileSync(path.join(DIR, 'timeline.json'), JSON.stringify(timeline, null, 1));
const fmt = (s) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;
console.log(`total ${fmt(timeline.duration)} (${timeline.voiced ? 'recorded voice' : 'estimated voice'})`);
for (const S of timeline.scenes) console.log(`  ${S.id.padEnd(9)} ${fmt(S.start)} - ${fmt(S.end)}  parts ${S.parts.map((p) => p.id).join(',')}`);
for (const w of warnings) console.log('WARN ' + w);
