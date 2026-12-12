/**
 * KHS image viewer (web): a radiology-style viewer for CT, MRI, X-ray and ultrasound.
 * Window and level, pan, zoom, scrolling through slices, cine loops, length, area (ROI) and point
 * measurements, rotate, flip, invert and full screen. Opens the KHS demo studies, or DICOM files
 * chosen on this device (read in the browser, never uploaded). Never fetches scan images from the web.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { useLang, useT } from '@/lib/i18n';
import { rtlFont } from '@/ui';
import { studyFromFiles } from './parse';
import type { Series, Study } from './types';
import type { ViewerProps } from './DicomViewer';

type Tool = 'wl' | 'pan' | 'zoom' | 'scroll' | 'length' | 'roi' | 'probe';
interface Mark { type: 'length' | 'roi' | 'probe'; a: [number, number]; b: [number, number]; frame: number }
interface View { zoom: number; px: number; py: number; rot: number; fh: boolean; fv: boolean }

const C = {
  bg: '#000000', chrome: '#0A0F0D', panel: '#0F1714', line: 'rgba(255,255,255,0.08)', text: '#E7EFEA', soft: '#93A69C',
  active: '#0F7B42', activeSoft: 'rgba(15,123,66,0.28)', gold: '#FDB913', overlay: '#D9F2E4', warn: '#FDE68A',
};
const VIEW0: View = { zoom: 1, px: 0, py: 0, rot: 0, fh: false, fv: false };

/* ---------- Small inline icons ---------- */
const ICONS: Record<string, string> = {
  wl: 'M12 3a9 9 0 1 0 0 18V3z M12 3a9 9 0 0 1 0 18',
  pan: 'M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3',
  zoom: 'M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM15.5 15.5 21 21M10.5 7.5v6M7.5 10.5h6',
  scroll: 'M6 7l6-4 6 4M6 17l6 4 6-4M4 12h16',
  length: 'M4 20 20 4M4 20l1-4M4 20l4-1M20 4l-4 1M20 4l-1 4',
  roi: 'M12 5c4.4 0 8 3.1 8 7s-3.6 7-8 7-8-3.1-8-7 3.6-7 8-7z',
  probe: 'M12 3v5M12 16v5M3 12h5M16 12h5M12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4z',
  invert: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 3v18',
  rotate: 'M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7',
  flip: 'M12 3v18M8 7 3 12l5 5V7zM16 7l5 5-5 5V7z',
  reset: 'M4 12a8 8 0 1 0 2.3-5.7M4 4v5h5',
  play: 'M7 4.5v15l12-7.5z',
  pause: 'M7 4h3.5v16H7zM13.5 4H17v16h-3.5z',
  clear: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',
  info: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 11v6M12 7.5v.01',
  full: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
  open: 'M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z M12 10v6M9 13h6',
  report: 'M7 3h7l4 4v14H7zM14 3v4h4M10 12h5M10 16h5',
  close: 'M6 6l12 12M18 6 6 18',
  prev: 'M15 5l-7 7 7 7',
  next: 'M9 5l7 7-7 7',
};
function Ico({ name, size = 20, color = C.text }: { name: string; size?: number; color?: string }) {
  const fill = name === 'play' || name === 'pause';
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" style={{ display: 'block', flexShrink: 0 }}>
      <path d={ICONS[name]} fill={fill ? color : 'none'} stroke={fill ? 'none' : color} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/* ---------- Drawing helpers ---------- */
function matrixFor(s: Series, v: View, W: number, H: number) {
  const wmm = s.cols * s.spacing[0], hmm = s.rows * s.spacing[1];
  const turned = v.rot % 180 !== 0;
  const fit = Math.min(W / (turned ? hmm : wmm), H / (turned ? wmm : hmm)) * 0.94;
  const k = fit * v.zoom;
  return new DOMMatrix()
    .translate(W / 2 + v.px, H / 2 + v.py)
    .rotate(v.rot)
    .scale(v.fh ? -k : k, v.fv ? -k : k)
    .translate(-wmm / 2, -hmm / 2)
    .scale(s.spacing[0], s.spacing[1]);
}

function roiStats(data: Float32Array, s: Series, a: [number, number], b: [number, number]) {
  const cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2, rx = Math.abs(b[0] - a[0]) / 2, ry = Math.abs(b[1] - a[1]) / 2;
  if (rx < 0.5 || ry < 0.5) return null;
  let n = 0, sum = 0, sq = 0, lo = Infinity, hi = -Infinity;
  for (let y = Math.max(0, Math.floor(cy - ry)); y <= Math.min(s.rows - 1, Math.ceil(cy + ry)); y++) {
    for (let x = Math.max(0, Math.floor(cx - rx)); x <= Math.min(s.cols - 1, Math.ceil(cx + rx)); x++) {
      const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
      if (dx * dx + dy * dy > 1) continue;
      const v = data[y * s.cols + x]!;
      n++; sum += v; sq += v * v; if (v < lo) lo = v; if (v > hi) hi = v;
    }
  }
  if (!n) return null;
  const mean = sum / n;
  return { mean, sd: Math.sqrt(Math.max(0, sq / n - mean * mean)), lo, hi, area: Math.PI * rx * ry * s.spacing[0] * s.spacing[1] };
}

/* ---------- The viewer ---------- */
export function DicomViewer({ study: initial, onClose, report, title }: ViewerProps) {
  const t = useT();
  const { rtl, lang, d } = useLang();
  const font = rtl ? rtlFont(lang) : 'Inter_500Medium';
  const fontStrong = rtl ? rtlFont(lang, 700) : 'Inter_600SemiBold';
  const [study, setStudy] = useState<Study>(initial);
  const [si, setSi] = useState(0);
  const s = study.series[si] ?? study.series[0]!;
  const [frame, setFrame] = useState(() => Math.floor((s.count - 1) / 2));
  const [win, setWin] = useState(s.window);
  const [tool, setTool] = useState<Tool>('wl');
  const [view, setView] = useState<View>(VIEW0);
  const [invert, setInvert] = useState(false);
  const [playing, setPlaying] = useState(!!s.cine);
  const [overlay, setOverlay] = useState(true);
  const [marks, setMarks] = useState<Record<string, Mark[]>>({});
  const [draft, setDraft] = useState<Mark | null>(null);
  const [hover, setHover] = useState<{ x: number; y: number; v: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [showReport, setShowReport] = useState(false);
  const [presetOpen, setPresetOpen] = useState(false);
  const [thumbs, setThumbs] = useState<Record<string, string>>({});
  const [size, setSize] = useState({ w: 0, h: 0 });
  const root = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const off = useRef<HTMLCanvasElement | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const [wide, setWide] = useState(true);

  // Switch series: start in the middle of the stack, with that series' own window.
  const pick = useCallback((i: number, st: Study = study) => {
    const n = st.series[i] ?? st.series[0]!;
    setSi(i);
    setFrame(n.cine ? 0 : Math.floor((n.count - 1) / 2));
    setWin(n.window);
    setPlaying(!!n.cine);
    setView(VIEW0);
    setDraft(null);
  }, [study]);

  useEffect(() => { setStudy(initial); pick(0, initial); }, [initial]); // eslint-disable-line react-hooks/exhaustive-deps

  // Size of the image area.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      setSize({ w: el.clientWidth, h: el.clientHeight });
      setWide((root.current?.clientWidth ?? 0) >= 900);
    });
    ro.observe(el);
    if (root.current) ro.observe(root.current);
    return () => ro.disconnect();
  }, []);

  // Draw.
  const data = useMemo(() => {
    try { return s.frame(frame); } catch { return null; }
  }, [s, frame]);
  useEffect(() => {
    const cv = canvas.current;
    if (!cv || !size.w || !size.h) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    if (cv.width !== Math.round(size.w * dpr) || cv.height !== Math.round(size.h * dpr)) {
      cv.width = Math.round(size.w * dpr);
      cv.height = Math.round(size.h * dpr);
    }
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, cv.width, cv.height);
    if (!data) return;
    if (!off.current) off.current = document.createElement('canvas');
    const o = off.current;
    if (o.width !== s.cols || o.height !== s.rows) { o.width = s.cols; o.height = s.rows; }
    const octx = o.getContext('2d')!;
    const img = octx.createImageData(s.cols, s.rows);
    const lo = win.center - win.width / 2, sc = 255 / Math.max(1e-6, win.width);
    const inv = invert !== !!s.invert;
    const px = img.data;
    for (let i = 0, j = 0; i < data.length; i++, j += 4) {
      let g = (data[i]! - lo) * sc;
      g = g < 0 ? 0 : g > 255 ? 255 : g;
      if (inv) g = 255 - g;
      px[j] = px[j + 1] = px[j + 2] = g;
      px[j + 3] = 255;
    }
    octx.putImageData(img, 0, 0);
    const m = matrixFor(s, view, size.w, size.h);
    ctx.setTransform(new DOMMatrix().scale(dpr, dpr).multiply(m));
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(o, 0, 0);

    // Measurements, drawn in screen space so lines stay thin and text upright.
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.direction = 'ltr';
    const list = [...(marks[s.uid] ?? []).filter((k) => k.frame === frame), ...(draft ? [draft] : [])];
    const scr = (p: [number, number]) => m.transformPoint(new DOMPoint(p[0], p[1]));
    ctx.font = `600 13px ${'Inter_600SemiBold'}, system-ui, sans-serif`;
    ctx.lineWidth = 1.6;
    const label = (txt: string[], x: number, y: number) => {
      const w = Math.max(...txt.map((l) => ctx.measureText(l).width)) + 12;
      const h = txt.length * 17 + 6;
      const lx = Math.min(size.w - w - 4, Math.max(4, x)), ly = Math.min(size.h - h - 4, Math.max(4, y));
      ctx.fillStyle = 'rgba(0,0,0,0.62)';
      ctx.beginPath();
      ctx.roundRect(lx, ly, w, h, 6);
      ctx.fill();
      ctx.fillStyle = C.gold;
      txt.forEach((l, i) => ctx.fillText(l, lx + 6, ly + 17 + i * 17));
    };
    for (const k of list) {
      ctx.strokeStyle = C.gold;
      ctx.fillStyle = C.gold;
      const A = scr(k.a), B = scr(k.b);
      if (k.type === 'length') {
        ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y); ctx.stroke();
        for (const P of [A, B]) { ctx.beginPath(); ctx.arc(P.x, P.y, 3.2, 0, Math.PI * 2); ctx.fill(); }
        const mm = Math.hypot((k.b[0] - k.a[0]) * s.spacing[0], (k.b[1] - k.a[1]) * s.spacing[1]);
        label([mm >= 10 ? `${(mm / 10).toFixed(2)} cm` : `${mm.toFixed(1)} mm`], (A.x + B.x) / 2 + 10, (A.y + B.y) / 2 - 12);
      } else if (k.type === 'roi') {
        const c = scr([(k.a[0] + k.b[0]) / 2, (k.a[1] + k.b[1]) / 2]);
        const ex = scr([k.b[0], (k.a[1] + k.b[1]) / 2]), ey = scr([(k.a[0] + k.b[0]) / 2, k.b[1]]);
        const rx = Math.hypot(ex.x - c.x, ex.y - c.y), ry = Math.hypot(ey.x - c.x, ey.y - c.y);
        const ang = Math.atan2(ex.y - c.y, ex.x - c.x);
        ctx.beginPath(); ctx.ellipse(c.x, c.y, Math.max(1, rx), Math.max(1, ry), ang, 0, Math.PI * 2); ctx.stroke();
        const st = roiStats(data, s, k.a, k.b);
        if (st) {
          const u = s.unit ? ` ${s.unit}` : '';
          label([`${t('viewer.mean')} ${st.mean.toFixed(1)}${u}`, `SD ${st.sd.toFixed(1)}`, `${t('viewer.minMax')} ${st.lo.toFixed(0)} / ${st.hi.toFixed(0)}`, st.area >= 100 ? `${(st.area / 100).toFixed(2)} cm²` : `${st.area.toFixed(1)} mm²`], c.x + Math.max(rx, ry) + 8, c.y - 34);
        }
      } else {
        ctx.beginPath(); ctx.moveTo(A.x - 9, A.y); ctx.lineTo(A.x + 9, A.y); ctx.moveTo(A.x, A.y - 9); ctx.lineTo(A.x, A.y + 9); ctx.stroke();
        const ix = Math.floor(k.a[0]), iy = Math.floor(k.a[1]);
        if (ix >= 0 && iy >= 0 && ix < s.cols && iy < s.rows) label([`${data[iy * s.cols + ix]!.toFixed(0)}${s.unit ? ` ${s.unit}` : ''}`], A.x + 10, A.y - 26);
      }
    }
  }, [data, s, win, invert, view, size, marks, draft, frame, t]);

  // Cine loop.
  useEffect(() => {
    if (!playing || s.count < 2) return;
    const id = setInterval(() => setFrame((f) => (f + 1) % s.count), 1000 / (s.fps ?? 10));
    return () => clearInterval(id);
  }, [playing, s]);

  // Small pictures of each series, worked out one at a time after the first image shows.
  useEffect(() => {
    let alive = true;
    const todo = study.series.filter((x) => !thumbs[x.uid]);
    const step = (i: number) => {
      if (!alive || i >= todo.length) return;
      const x = todo[i]!;
      try {
        const f = x.frame(x.cine ? 0 : Math.floor((x.count - 1) / 2));
        const c = document.createElement('canvas');
        c.width = x.cols; c.height = x.rows;
        const g = c.getContext('2d')!;
        const im = g.createImageData(x.cols, x.rows);
        const lo = x.window.center - x.window.width / 2, sc = 255 / x.window.width;
        for (let k = 0, j = 0; k < f.length; k++, j += 4) {
          let v = Math.max(0, Math.min(255, (f[k]! - lo) * sc));
          if (x.invert) v = 255 - v;
          im.data[j] = im.data[j + 1] = im.data[j + 2] = v; im.data[j + 3] = 255;
        }
        g.putImageData(im, 0, 0);
        const url = c.toDataURL('image/jpeg', 0.7);
        setThumbs((p) => ({ ...p, [x.uid]: url }));
      } catch { /* leave it blank */ }
      setTimeout(() => step(i + 1), 30);
    };
    const id = setTimeout(() => step(0), 250);
    return () => { alive = false; clearTimeout(id); };
  }, [study]); // eslint-disable-line react-hooks/exhaustive-deps

  // Keyboard: arrows move through slices, + and - zoom, I inverts, R resets, space plays.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { setFrame((f) => Math.max(0, f - 1)); e.preventDefault(); }
      else if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { setFrame((f) => Math.min(s.count - 1, f + 1)); e.preventDefault(); }
      else if (e.key === '+' || e.key === '=') setView((v) => ({ ...v, zoom: Math.min(12, v.zoom * 1.2) }));
      else if (e.key === '-') setView((v) => ({ ...v, zoom: Math.max(0.3, v.zoom / 1.2) }));
      else if (e.key.toLowerCase() === 'i') setInvert((v) => !v);
      else if (e.key.toLowerCase() === 'r') resetAll();
      else if (e.key === ' ' && s.count > 1) { setPlaying((p) => !p); e.preventDefault(); }
      else if (e.key === 'Escape') { setPresetOpen(false); setShowReport(false); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }); // eslint-disable-line react-hooks/exhaustive-deps

  const resetAll = () => { setView(VIEW0); setWin(s.window); setInvert(false); };

  // Pointer input: one finger or the mouse uses the chosen tool; two fingers pinch to zoom and move.
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const start = useRef<{ x: number; y: number; win: typeof win; view: View; frame: number; pinch?: { d: number; cx: number; cy: number } } | null>(null);
  const local = (e: { clientX: number; clientY: number }) => {
    const r = canvas.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const toImage = (p: { x: number; y: number }): [number, number] => {
    const q = matrixFor(s, view, size.w, size.h).inverse().transformPoint(new DOMPoint(p.x, p.y));
    return [q.x, q.y];
  };
  const onDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    const p = local(e);
    pointers.current.set(e.pointerId, p);
    setPresetOpen(false);
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()] as [{ x: number; y: number }, { x: number; y: number }];
      start.current = { x: p.x, y: p.y, win, view, frame, pinch: { d: Math.hypot(a.x - b.x, a.y - b.y), cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2 } };
      setDraft(null);
      return;
    }
    start.current = { x: p.x, y: p.y, win, view, frame };
    if (tool === 'length' || tool === 'roi' || tool === 'probe') {
      const ip = toImage(p);
      setDraft({ type: tool, a: ip, b: ip, frame });
    }
  };
  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const p = local(e);
    if (e.pointerType === 'mouse' && data) {
      const [ix, iy] = toImage(p);
      const x = Math.floor(ix), y = Math.floor(iy);
      setHover(x >= 0 && y >= 0 && x < s.cols && y < s.rows ? { x, y, v: data[y * s.cols + x]! } : null);
    }
    if (!pointers.current.has(e.pointerId) || !start.current) return;
    pointers.current.set(e.pointerId, p);
    const st = start.current;
    if (st.pinch && pointers.current.size >= 2) {
      const [a, b] = [...pointers.current.values()] as [{ x: number; y: number }, { x: number; y: number }];
      const dist = Math.hypot(a.x - b.x, a.y - b.y), cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2;
      setView({ ...st.view, zoom: Math.max(0.3, Math.min(12, st.view.zoom * (dist / Math.max(1, st.pinch.d)))), px: st.view.px + cx - st.pinch.cx, py: st.view.py + cy - st.pinch.cy });
      return;
    }
    const dx = p.x - st.x, dy = p.y - st.y;
    if (tool === 'wl') setWin({ width: Math.max(1, st.win.width + dx * Math.max(1, st.win.width) / 160), center: st.win.center + dy * Math.max(1, st.win.width) / 320 });
    else if (tool === 'pan') setView({ ...st.view, px: st.view.px + dx, py: st.view.py + dy });
    else if (tool === 'zoom') setView({ ...st.view, zoom: Math.max(0.3, Math.min(12, st.view.zoom * Math.exp(-dy / 180))) });
    else if (tool === 'scroll') setFrame(Math.max(0, Math.min(s.count - 1, st.frame + Math.round(dy / Math.max(3, Math.min(10, size.h / s.count))))));
    else if (draft) setDraft({ ...draft, b: tool === 'probe' ? toImage(p) : toImage(p), a: tool === 'probe' ? toImage(p) : draft.a });
  };
  const onUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size > 0) return;
    start.current = null;
    if (draft) {
      const big = draft.type === 'probe' || Math.hypot(draft.b[0] - draft.a[0], draft.b[1] - draft.a[1]) > 2;
      if (big) setMarks((m) => ({ ...m, [s.uid]: [...(m[s.uid] ?? []), draft] }));
      setDraft(null);
    }
  };
  const onWheel = (e: React.WheelEvent) => {
    if (e.ctrlKey || e.metaKey) {
      setView((v) => ({ ...v, zoom: Math.max(0.3, Math.min(12, v.zoom * Math.exp(-e.deltaY / 300))) }));
    } else if (s.count > 1) {
      setFrame((f) => Math.max(0, Math.min(s.count - 1, f + (e.deltaY > 0 ? 1 : -1))));
    }
  };
  // Stop the page scrolling and the browser zooming while the wheel is used on the image.
  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const stop = (ev: WheelEvent) => ev.preventDefault();
    el.addEventListener('wheel', stop, { passive: false });
    return () => el.removeEventListener('wheel', stop);
  }, []);

  const openFiles = async (list: FileList | null) => {
    if (!list?.length) return;
    setBusy(true);
    setNote(null);
    const res = await studyFromFiles([...list]);
    setBusy(false);
    if (!res.study) { setNote(res.compressed ? t('viewer.compressed') : t('viewer.unsupported')); return; }
    setThumbs({});
    setMarks({});
    setStudy(res.study);
    pick(0, res.study);
    if (res.failed || res.compressed) setNote(t('viewer.someSkipped', { n: res.failed + res.compressed }));
  };

  const fullScreen = () => {
    const el = root.current as (HTMLDivElement & { webkitRequestFullscreen?: () => void }) | null;
    if (!el) return;
    if (document.fullscreenElement) void document.exitFullscreen();
    else if (el.requestFullscreen) void el.requestFullscreen().catch(() => undefined);
    else el.webkitRequestFullscreen?.();
  };

  /* ---------- Layout pieces ---------- */
  const txt = (extra?: CSSProperties): CSSProperties => ({ fontFamily: font, color: C.text, fontSize: 13, lineHeight: '17px', ...extra });
  const btn = (on: boolean, extra?: CSSProperties): CSSProperties => ({
    display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 3, minWidth: wide ? 58 : 52, height: 52, padding: '0 6px',
    borderRadius: 10, border: 'none', cursor: 'pointer', background: on ? C.activeSoft : 'transparent', boxShadow: on ? `inset 0 0 0 1px ${C.active}` : 'none',
    color: C.text, flexShrink: 0, ...extra,
  });
  const ToolBtn = ({ k, icon, label, on, onClick }: { k: string; icon: string; label: string; on?: boolean; onClick: () => void }) => (
    <button key={k} type="button" onClick={onClick} aria-pressed={on} title={label} style={btn(!!on)}>
      <Ico name={icon} color={on ? '#7EE2A8' : C.text} />
      <span style={txt({ fontSize: 10.5, lineHeight: '12px', color: on ? '#BDF2D2' : C.soft, whiteSpace: 'nowrap' })}>{label}</span>
    </button>
  );
  const sep = <div style={{ width: 1, alignSelf: 'stretch', margin: '8px 4px', background: C.line, flexShrink: 0 }} />;

  const tools: [Tool, string][] = [['wl', 'wl'], ['pan', 'pan'], ['zoom', 'zoom'], ['scroll', 'scroll'], ['length', 'length'], ['roi', 'roi'], ['probe', 'probe']];
  const loc = s.location ? s.location(frame) : null;
  const marksHere = (marks[s.uid] ?? []).length;
  const orient = (() => {
    if (!s.orient) return null;
    // Rotate and flip the letters with the picture: [top, right, bottom, left].
    let o = [...s.orient] as string[];
    if (view.fh) o = [o[0]!, o[3]!, o[2]!, o[1]!];
    if (view.fv) o = [o[2]!, o[1]!, o[0]!, o[3]!];
    const turns = ((view.rot / 90) % 4 + 4) % 4;
    for (let i = 0; i < turns; i++) o = [o[3]!, o[0]!, o[1]!, o[2]!];
    return o;
  })();
  // Scale bar: a round number of centimetres about a fifth of the image height.
  const scale = (() => {
    if (!size.h) return null;
    const m = matrixFor(s, view, size.w, size.h);
    const pxPerMm = Math.hypot(m.a, m.b) / s.spacing[0];
    const target = size.h * 0.22 / pxPerMm;
    const steps = [5, 10, 20, 50, 100, 200];
    const mm = steps.reduce((best, v) => (Math.abs(v - target) < Math.abs(best - target) ? v : best), 10);
    return { mm, px: mm * pxPerMm };
  })();

  const corner = (pos: CSSProperties, lines: (string | false | null | undefined)[]) => (
    <div style={{ position: 'absolute', ...pos, pointerEvents: 'none', display: 'flex', flexDirection: 'column', gap: 1, maxWidth: '46%' }}>
      {lines.filter(Boolean).map((l, i) => (
        <span key={i} style={{ fontFamily: 'Inter_500Medium, system-ui, sans-serif', fontSize: wide ? 12.5 : 11, lineHeight: wide ? '16px' : '14px', color: C.overlay, textShadow: '0 1px 2px #000, 0 0 6px #000', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', direction: 'ltr', textAlign: (pos.right !== undefined ? 'right' : 'left') as CSSProperties['textAlign'] }}>{l}</span>
      ))}
    </div>
  );

  const seriesList = (
    <div style={{ display: 'flex', flexDirection: wide ? 'column' : 'row', gap: 8, padding: 10, overflowX: wide ? 'hidden' : 'auto', overflowY: wide ? 'auto' : 'hidden' }}>
      {study.series.map((x, i) => (
        <button key={x.uid} type="button" onClick={() => pick(i)} aria-pressed={i === si}
          style={{ display: 'flex', flexDirection: 'column', gap: 6, padding: 6, width: wide ? '100%' : 112, flexShrink: 0, borderRadius: 12, cursor: 'pointer', textAlign: 'start',
            background: i === si ? C.activeSoft : 'rgba(255,255,255,0.03)', border: `1px solid ${i === si ? C.active : C.line}` }}>
          <div style={{ width: '100%', aspectRatio: '1 / 1', borderRadius: 8, background: '#000', overflow: 'hidden', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            {thumbs[x.uid] ? <img src={thumbs[x.uid]} alt="" style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} draggable={false} /> : <div style={{ width: 22, height: 22, borderRadius: 11, border: `2px solid ${C.line}`, borderTopColor: C.gold, animation: 'khsspin 0.9s linear infinite' }} />}
            <span style={{ position: 'absolute', top: 4, left: 6, fontFamily: 'Inter_600SemiBold', fontSize: 10, color: C.overlay, textShadow: '0 1px 2px #000' }}>{x.modality}</span>
            <span style={{ position: 'absolute', bottom: 4, right: 6, fontFamily: 'Inter_600SemiBold', fontSize: 10, color: C.overlay, textShadow: '0 1px 2px #000' }}>{x.count}</span>
          </div>
          <span style={{ fontFamily: 'Inter_600SemiBold, system-ui', fontSize: 11.5, lineHeight: '14px', color: C.text, direction: 'ltr', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{x.number}. {x.description}</span>
          <span style={txt({ fontSize: 10.5, lineHeight: '13px', color: C.soft })}>{t('viewer.images', { n: d(String(x.count)) })}</span>
        </button>
      ))}
    </div>
  );

  const toolbar = (
    <div style={{ display: 'flex', alignItems: 'center', gap: 2, padding: '6px 8px', overflowX: 'auto', background: C.chrome, borderBottom: `1px solid ${C.line}`, scrollbarWidth: 'none' as CSSProperties['scrollbarWidth'] }}>
      {tools.map(([k, icon]) => <ToolBtn key={k} k={k} icon={icon} label={t(`viewer.tool.${k}`)} on={tool === k} onClick={() => setTool(k)} />)}
      {sep}
      <div style={{ position: 'relative', flexShrink: 0 }}>
        <button type="button" onClick={() => setPresetOpen((v) => !v)} aria-expanded={presetOpen} style={btn(presetOpen, { minWidth: 76 })}>
          <span style={txt({ fontFamily: 'Inter_600SemiBold', fontSize: 12, direction: 'ltr' })}>{Math.round(win.width)} / {Math.round(win.center)}</span>
          <span style={txt({ fontSize: 10.5, lineHeight: '12px', color: C.soft })}>{t('viewer.presets')} ▾</span>
        </button>
      </div>
      <ToolBtn k="invert" icon="invert" label={t('viewer.invert')} on={invert} onClick={() => setInvert((v) => !v)} />
      <ToolBtn k="rotate" icon="rotate" label={t('viewer.rotate')} onClick={() => setView((v) => ({ ...v, rot: (v.rot + 90) % 360 }))} />
      <ToolBtn k="flip" icon="flip" label={t('viewer.flip')} on={view.fh} onClick={() => setView((v) => ({ ...v, fh: !v.fh }))} />
      <ToolBtn k="reset" icon="reset" label={t('viewer.reset')} onClick={resetAll} />
      {s.count > 1 ? <ToolBtn k="play" icon={playing ? 'pause' : 'play'} label={playing ? t('viewer.pause') : t('viewer.play')} on={playing} onClick={() => setPlaying((p) => !p)} /> : null}
      {marksHere ? <ToolBtn k="clear" icon="clear" label={t('viewer.clear')} onClick={() => setMarks((m) => ({ ...m, [s.uid]: [] }))} /> : null}
      {sep}
      <ToolBtn k="info" icon="info" label={t('viewer.info')} on={overlay} onClick={() => setOverlay((v) => !v)} />
      <ToolBtn k="open" icon="open" label={t('viewer.open')} onClick={() => fileInput.current?.click()} />
      {report ? <ToolBtn k="report" icon="report" label={t('viewer.report')} on={showReport} onClick={() => setShowReport((v) => !v)} /> : null}
      <ToolBtn k="full" icon="full" label={t('viewer.fullScreen')} onClick={fullScreen} />
    </div>
  );

  const presetMenu = presetOpen ? (
    <div role="menu" style={{ direction: rtl ? 'rtl' : 'ltr', position: 'absolute', top: 8, [rtl ? 'right' : 'left']: 8, zIndex: 5, minWidth: 220, background: 'rgba(12,18,16,0.97)', border: `1px solid ${C.line}`, borderRadius: 12, padding: 6, boxShadow: '0 12px 30px rgba(0,0,0,0.5)' }}>
      {s.presets.map((p) => (
        <button key={p.key} type="button" role="menuitem" onClick={() => { setWin({ center: p.center, width: p.width }); setPresetOpen(false); }}
          style={{ display: 'flex', width: '100%', justifyContent: 'space-between', alignItems: 'center', gap: 16, padding: '10px 12px', borderRadius: 8, border: 'none', cursor: 'pointer', background: win.center === p.center && win.width === p.width ? C.activeSoft : 'transparent' }}>
          <span style={txt({ fontFamily: fontStrong })}>{t(`viewer.preset.${p.key}`)}</span>
          <span style={txt({ color: C.soft, fontSize: 12, direction: 'ltr' })}>{p.width} / {p.center}</span>
        </button>
      ))}
    </div>
  ) : null;

  const slider = s.count > 1 ? (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 12px', background: C.chrome, borderTop: `1px solid ${C.line}`, direction: 'ltr' }}>
      <button type="button" aria-label={t('viewer.prevImage')} onClick={() => setFrame((f) => Math.max(0, f - 1))} style={btn(false, { minWidth: 40, height: 40 })}><Ico name="prev" /></button>
      <input type="range" min={0} max={s.count - 1} value={frame} onChange={(e) => setFrame(Number(e.target.value))} aria-label={t('viewer.image')}
        style={{ flex: 1, accentColor: C.gold, height: 28 }} />
      <button type="button" aria-label={t('viewer.nextImage')} onClick={() => setFrame((f) => Math.min(s.count - 1, f + 1))} style={btn(false, { minWidth: 40, height: 40 })}><Ico name="next" /></button>
      <span style={{ fontFamily: 'Inter_600SemiBold', fontSize: 13, color: C.text, minWidth: 64, textAlign: 'right' }}>{frame + 1} / {s.count}</span>
    </div>
  ) : null;

  const p = study.patient;
  return (
    <div ref={root} style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, height: '100%', width: '100%', background: C.bg, color: C.text, userSelect: 'none', WebkitUserSelect: 'none', direction: rtl ? 'rtl' : 'ltr' }}>
      <style>{'@keyframes khsspin{to{transform:rotate(360deg)}}'}</style>
      <input ref={fileInput} type="file" multiple accept=".dcm,application/dicom,*/*" style={{ display: 'none' }} onChange={(e) => { void openFiles(e.target.files); e.target.value = ''; }} />
      {/* Title bar. */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 10px', background: C.panel, borderBottom: `1px solid ${C.line}` }}>
        {onClose ? (
          <button type="button" onClick={onClose} aria-label={t('viewer.close')} style={btn(false, { minWidth: 40, height: 40 })}><Ico name={rtl ? 'next' : 'prev'} /></button>
        ) : null}
        <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
          <span style={txt({ fontFamily: fontStrong, fontSize: 15, lineHeight: '20px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' })}>{title ?? t('viewer.title')}</span>
          <span style={{ fontFamily: 'Inter_500Medium', fontSize: 12, color: C.soft, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', direction: 'ltr', textAlign: rtl ? 'right' : 'left' }}>{study.description} · {study.date}</span>
        </div>
        <span style={txt({ fontSize: 11.5, lineHeight: '15px', color: study.synthetic ? C.warn : '#A7F3D0', background: study.synthetic ? 'rgba(253,230,138,0.1)' : 'rgba(16,185,129,0.12)', padding: '5px 10px', borderRadius: 999, flexShrink: 1, maxWidth: wide ? 380 : 150, textAlign: 'center' })}>
          {study.synthetic ? t('viewer.demo') : t('viewer.local')}
        </span>
      </div>
      {toolbar}
      <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: wide ? 'row' : 'column' }}>
        {wide ? <div style={{ width: 196, flexShrink: 0, background: C.panel, borderInlineEnd: `1px solid ${C.line}`, overflowY: 'auto' }}>{seriesList}</div> : null}
        <div style={{ flex: 1, minHeight: 0, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
          <div ref={box} style={{ flex: 1, minHeight: 0, position: 'relative', overflow: 'hidden', background: '#000', direction: 'ltr' }}>
            <canvas ref={canvas} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} onPointerLeave={() => setHover(null)} onWheel={onWheel}
              onDoubleClick={() => setView(VIEW0)}
              style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', touchAction: 'none', cursor: tool === 'pan' ? 'grab' : tool === 'zoom' ? 'zoom-in' : tool === 'scroll' ? 'ns-resize' : 'crosshair' }} />
            {presetMenu}
            {overlay && data ? (
              <>
                {corner({ top: 10, left: 12 }, [p.name || '—', p.id ? `ID: ${p.id}` : null, [p.dob, p.sex].filter(Boolean).join(' · ') || null, study.accession ? `Acc: ${study.accession}` : null])}
                {corner({ top: 10, right: 12 }, [study.institution, study.description, `Se: ${s.number}  ${s.description}`, `Im: ${frame + 1}/${s.count}`, study.date])}
                {corner({ bottom: 10, left: 12 }, [
                  hover ? `X ${hover.x}  Y ${hover.y}  ${s.unit ? `${hover.v.toFixed(0)} ${s.unit}` : `${t('viewer.value')} ${hover.v.toFixed(0)}`}` : null,
                  `WW ${Math.round(win.width)}  WL ${Math.round(win.center)}`, `${t('viewer.zoomShort')} ${Math.round(view.zoom * 100)}%${view.rot ? `  ${view.rot}°` : ''}`,
                  s.thickness ? `${t('viewer.thickness')} ${s.thickness} mm` : null, loc !== null && loc !== undefined ? `${t('viewer.location')} ${loc.toFixed(1)} mm` : null,
                ])}
                {corner({ bottom: 10, right: 12 }, [s.scanner, `${s.cols} × ${s.rows}`, study.synthetic && wide ? 'KHS DEMO · NOT FOR DIAGNOSIS' : null])}
                {orient ? (
                  <>
                    {[{ top: 8, left: '50%', transform: 'translateX(-50%)' }, { right: 10, top: '50%', transform: 'translateY(-50%)' }, { bottom: 8, left: '50%', transform: 'translateX(-50%)' }, { left: 10, top: '50%', transform: 'translateY(-50%)' }].map((pos, i) => orient[i] ? (
                      <span key={i} style={{ position: 'absolute', ...pos, pointerEvents: 'none', fontFamily: 'Inter_700Bold, Inter_600SemiBold, system-ui', fontSize: 15, color: C.gold, textShadow: '0 1px 3px #000' } as CSSProperties}>{orient[i]}</span>
                    ) : null)}
                  </>
                ) : null}
                {scale && scale.px > 20 ? (
                  <div style={{ position: 'absolute', right: 30, top: '50%', height: scale.px, transform: 'translateY(-50%)', width: 8, borderRight: `1.5px solid ${C.overlay}`, pointerEvents: 'none', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                    {Array.from({ length: Math.min(11, scale.mm / 10 + 1 || 2) }, (_, i) => <div key={i} style={{ height: 1.5, width: i % 5 === 0 ? 8 : 5, background: C.overlay, marginLeft: 'auto' }} />)}
                    <span style={{ position: 'absolute', right: 12, bottom: -4, fontFamily: 'Inter_500Medium', fontSize: 11, color: C.overlay, textShadow: '0 1px 2px #000', whiteSpace: 'nowrap' }}>{scale.mm >= 10 ? `${scale.mm / 10} cm` : `${scale.mm} mm`}</span>
                  </div>
                ) : null}
              </>
            ) : null}
            {!data || busy ? (
              <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12, pointerEvents: 'none' }}>
                <div style={{ width: 34, height: 34, borderRadius: 17, border: `3px solid ${C.line}`, borderTopColor: C.gold, animation: 'khsspin 0.9s linear infinite' }} />
                <span style={txt({ color: C.soft })}>{t('viewer.loading')}</span>
              </div>
            ) : null}
            {note ? (
              <div role="status" style={{ direction: rtl ? 'rtl' : 'ltr', position: 'absolute', left: 12, right: 12, bottom: 70, margin: '0 auto', maxWidth: 520, background: 'rgba(30,20,0,0.92)', border: '1px solid rgba(253,230,138,0.4)', borderRadius: 12, padding: '10px 14px', display: 'flex', gap: 10, alignItems: 'center' }}>
                <span style={txt({ color: C.warn, flex: 1 })}>{note}</span>
                <button type="button" onClick={() => setNote(null)} aria-label={t('viewer.close')} style={btn(false, { minWidth: 32, height: 32 })}><Ico name="close" size={16} /></button>
              </div>
            ) : null}
            {showReport && report ? (
              <div style={{ direction: rtl ? 'rtl' : 'ltr', position: 'absolute', top: 10, bottom: 10, [rtl ? 'left' : 'right']: 10, width: wide ? 380 : 'calc(100% - 20px)', background: 'rgba(10,15,13,0.96)', border: `1px solid ${C.line}`, borderRadius: 14, padding: 16, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 10, boxShadow: '0 16px 40px rgba(0,0,0,0.6)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={txt({ fontFamily: fontStrong, fontSize: 16, lineHeight: '22px', flex: 1 })}>{t('viewer.report')}</span>
                  <button type="button" onClick={() => setShowReport(false)} aria-label={t('viewer.close')} style={btn(false, { minWidth: 36, height: 36 })}><Ico name="close" size={18} /></button>
                </div>
                {report}
              </div>
            ) : null}
          </div>
          {slider}
          {!wide ? <div style={{ background: C.panel, borderTop: `1px solid ${C.line}` }}>{seriesList}</div> : null}
        </div>
      </div>
    </div>
  );
}

export type { ViewerProps };
export function ReportText({ children }: { children: ReactNode }) {
  return <div style={{ fontFamily: 'Inter_400Regular, system-ui', fontSize: 14, lineHeight: '22px', color: C.text, whiteSpace: 'pre-wrap' }}>{children}</div>;
}
