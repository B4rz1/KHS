/**
 * Reads DICOM files chosen on this device, in the browser. Nothing is uploaded.
 * Handles uncompressed images (implicit and explicit little endian, 8 or 16 bit, greyscale or RGB,
 * single or multi-frame). Compressed files (JPEG and others) are reported as not supported yet.
 */
import { cached, type Series, type Study } from './types';

export class DicomError extends Error {
  constructor(public code: 'notDicom' | 'compressed' | 'noPixels') {
    super(code);
  }
}

interface Parsed {
  tags: Map<string, string>;
  rows: number;
  cols: number;
  frames: Float32Array[];
}

const LONG_VR = new Set(['OB', 'OW', 'OF', 'SQ', 'UT', 'UN', 'OD', 'OL', 'UC', 'UR', 'UV', 'SV', 'OV']);
const US_TAGS = new Set(['00280002', '00280010', '00280011', '00280100', '00280101', '00280103', '00280006']);
const WANT = new Set([
  '00100010', '00100020', '00100030', '00100040', '00080020', '00081030', '0008103E', '00080060', '00080080', '00080050',
  '0020000E', '00200011', '00200013', '00200032', '00200037', '00280030', '00180050', '00281050', '00281051', '00281052',
  '00281053', '00280008', '00180060', '00280004', '00020010', '00280006',
]);

const tagKey = (g: number, e: number) => (g.toString(16).padStart(4, '0') + e.toString(16).padStart(4, '0')).toUpperCase();

export function parseDicom(buf: ArrayBuffer): Parsed {
  const dv = new DataView(buf);
  const bytes = new Uint8Array(buf);
  const str = (o: number, n: number) => {
    let s = '';
    for (let i = 0; i < n; i++) s += String.fromCharCode(bytes[o + i]!);
    return s.replace(/[\0\s]+$/g, '').trim();
  };
  let pos = 0;
  if (buf.byteLength > 132 && str(128, 4) === 'DICM') pos = 132;
  const tags = new Map<string, string>();
  let explicit = true;
  let pixel: { off: number; len: number } | null = null;

  const parse = (end: number, stopAtItemEnd: boolean): number => {
    while (pos + 8 <= end) {
      const ex = explicit || dv.getUint16(pos, true) === 0x0002;
      const g = dv.getUint16(pos, true), e = dv.getUint16(pos + 2, true);
      const key = tagKey(g, e);
      if (g === 0xfffe) {
        const len = dv.getUint32(pos + 4, true);
        pos += 8;
        if (e === 0xe00d) { if (stopAtItemEnd) return pos; continue; }
        if (e === 0xe0dd) return pos;
        if (e === 0xe000) {
          if (len === 0xffffffff) parse(end, true); else pos += len;
          continue;
        }
        continue;
      }
      let vr = '';
      let len: number;
      let hdr: number;
      if (ex) {
        vr = String.fromCharCode(bytes[pos + 4]!, bytes[pos + 5]!);
        if (!/^[A-Z]{2}$/.test(vr)) throw new DicomError('notDicom');
        if (LONG_VR.has(vr)) { len = dv.getUint32(pos + 8, true); hdr = 12; } else { len = dv.getUint16(pos + 6, true); hdr = 8; }
      } else {
        len = dv.getUint32(pos + 4, true);
        hdr = 8;
        vr = US_TAGS.has(key) ? 'US' : key === '7FE00010' ? 'OW' : '';
      }
      pos += hdr;
      if (key === '7FE00010') {
        if (len === 0xffffffff) throw new DicomError('compressed');
        pixel = { off: pos, len };
        pos += len;
        continue;
      }
      if (len === 0xffffffff) {
        parse(end, false); // a sequence: read past it
        continue;
      }
      if (pos + len > end) throw new DicomError('notDicom');
      if (US_TAGS.has(key)) tags.set(key, String(dv.getUint16(pos, true)));
      else if (WANT.has(key) && !(key === '00020010' && tags.has(key))) tags.set(key, str(pos, len));
      pos += len;
    }
    return pos;
  };

  // File meta (group 0002) is always explicit little endian; then the transfer syntax decides.
  if (pos === 132) {
    while (pos + 8 <= buf.byteLength && dv.getUint16(pos, true) === 0x0002) {
      const e = dv.getUint16(pos + 2, true);
      const vr = String.fromCharCode(bytes[pos + 4]!, bytes[pos + 5]!);
      let len: number, hdr: number;
      if (LONG_VR.has(vr)) { len = dv.getUint32(pos + 8, true); hdr = 12; } else { len = dv.getUint16(pos + 6, true); hdr = 8; }
      if (e === 0x0010) tags.set('00020010', str(pos + hdr, len));
      pos += hdr + len;
    }
  }
  const ts = tags.get('00020010') ?? '1.2.840.10008.1.2';
  if (ts === '1.2.840.10008.1.2') explicit = false;
  else if (ts === '1.2.840.10008.1.2.1') explicit = true;
  else throw new DicomError('compressed');
  if (pos === 0) explicit = /^[A-Z]{2}$/.test(String.fromCharCode(bytes[4] ?? 0, bytes[5] ?? 0));
  parse(buf.byteLength, false);

  if (!pixel) throw new DicomError('noPixels');
  const { off, len } = pixel;
  const rows = Number(tags.get('00280010') ?? 0), cols = Number(tags.get('00280011') ?? 0);
  if (!rows || !cols) throw new DicomError('noPixels');
  const bits = Number(tags.get('00280100') ?? 16);
  const signed = tags.get('00280103') === '1';
  const spp = Number(tags.get('00280002') ?? 1);
  const planar = tags.get('00280006') === '1';
  const slope = Number(tags.get('00281053') ?? 1) || 1;
  const icpt = Number(tags.get('00281052') ?? 0) || 0;
  const nFrames = Math.max(1, Number(tags.get('00280008') ?? 1) || 1);
  const px = rows * cols;
  const bpp = bits / 8;
  const frameBytes = px * spp * bpp;
  if (off + frameBytes * nFrames > buf.byteLength || len < frameBytes) throw new DicomError('noPixels');
  const frames: Float32Array[] = [];
  for (let f = 0; f < nFrames; f++) {
    const start = off + f * frameBytes;
    const raw = buf.slice(start, start + frameBytes);
    const src = bits === 8 ? new Uint8Array(raw) : signed ? new Int16Array(raw) : new Uint16Array(raw);
    const out = new Float32Array(px);
    if (spp === 3) {
      for (let i = 0; i < px; i++) {
        const r = planar ? src[i]! : src[i * 3]!, g = planar ? src[px + i]! : src[i * 3 + 1]!, b = planar ? src[2 * px + i]! : src[i * 3 + 2]!;
        out[i] = 0.299 * r + 0.587 * g + 0.114 * b;
      }
    } else for (let i = 0; i < px; i++) out[i] = src[i]! * slope + icpt;
    frames.push(out);
  }
  return { tags, rows, cols, frames };
}

/** Orientation letter of a direction in patient space (L/R, P/A, H/F as S/I). */
function letter(v: number[]) {
  const [x = 0, y = 0, z = 0] = v;
  const ax = Math.abs(x), ay = Math.abs(y), az = Math.abs(z);
  if (ax >= ay && ax >= az) return x > 0 ? 'L' : 'R';
  if (ay >= az) return y > 0 ? 'P' : 'A';
  return z > 0 ? 'S' : 'I';
}
const opposite: Record<string, string> = { L: 'R', R: 'L', P: 'A', A: 'P', S: 'I', I: 'S' };

const prettyName = (n: string) => n.split('^').filter(Boolean).join(' ');
const prettyDate = (d?: string) => (d && /^\d{8}$/.test(d) ? `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6, 8)}` : d ?? '');

/** Builds a study from the files picked on the device. Files that cannot be read are counted, not fatal. */
export async function studyFromFiles(files: File[]): Promise<{ study: Study | null; failed: number; compressed: number }> {
  const parsed: Parsed[] = [];
  let failed = 0, compressed = 0;
  for (const f of files) {
    try {
      parsed.push(parseDicom(await f.arrayBuffer()));
    } catch (e) {
      if (e instanceof DicomError && e.code === 'compressed') compressed++; else failed++;
    }
  }
  if (!parsed.length) return { study: null, failed, compressed };
  const groups = new Map<string, Parsed[]>();
  for (const p of parsed) {
    const k = p.tags.get('0020000E') ?? `${p.tags.get('00200011') ?? '0'}-${p.rows}x${p.cols}`;
    const l = groups.get(k);
    if (l) l.push(p); else groups.set(k, [p]);
  }
  const series: Series[] = [];
  for (const [uid, list] of groups) {
    const first = list[0]!;
    const iop = (first.tags.get('00200037') ?? '').split('\\').map(Number);
    const hasIop = iop.length === 6 && iop.every((v) => !Number.isNaN(v));
    const row = hasIop ? iop.slice(0, 3) : null, col = hasIop ? iop.slice(3, 6) : null;
    const normal = row && col ? [row[1]! * col[2]! - row[2]! * col[1]!, row[2]! * col[0]! - row[0]! * col[2]!, row[0]! * col[1]! - row[1]! * col[0]!] : null;
    const posOf = (p: Parsed) => {
      const ipp = (p.tags.get('00200032') ?? '').split('\\').map(Number);
      if (normal && ipp.length === 3 && ipp.every((v) => !Number.isNaN(v))) return ipp[0]! * normal[0]! + ipp[1]! * normal[1]! + ipp[2]! * normal[2]!;
      return null;
    };
    list.sort((a, b) => {
      const pa = posOf(a), pb = posOf(b);
      if (pa !== null && pb !== null && pa !== pb) return pa - pb;
      return Number(a.tags.get('00200013') ?? 0) - Number(b.tags.get('00200013') ?? 0);
    });
    const frames = list.flatMap((p) => p.frames);
    const locs = list.flatMap((p) => p.frames.map(() => posOf(p)));
    const sp = (first.tags.get('00280030') ?? '').split('\\').map(Number);
    const spacing: [number, number] = sp.length === 2 && sp[0]! > 0 && sp[1]! > 0 ? [sp[1]!, sp[0]!] : [1, 1];
    const wc = Number((first.tags.get('00281050') ?? '').split('\\')[0]);
    const ww = Number((first.tags.get('00281051') ?? '').split('\\')[0]);
    let window = { center: wc, width: ww };
    if (!(ww > 0) || Number.isNaN(wc)) {
      const f0 = frames[0]!;
      let lo = Infinity, hi = -Infinity;
      for (let i = 0; i < f0.length; i += 7) { const v = f0[i]!; if (v < lo) lo = v; if (v > hi) hi = v; }
      window = { center: (lo + hi) / 2, width: Math.max(1, hi - lo) };
    }
    const modality = first.tags.get('00080060') ?? 'OT';
    const orient: Series['orient'] = row && col ? [opposite[letter(col)]!, letter(row), letter(col), opposite[letter(row)]!] : undefined;
    series.push({
      uid, number: Number(first.tags.get('00200011') ?? series.length + 1), description: first.tags.get('0008103E') || modality,
      modality, count: frames.length, cols: first.cols, rows: first.rows, spacing,
      thickness: Number(first.tags.get('00180050')) || undefined,
      location: locs.some((l) => l !== null) ? (i) => locs[i] ?? 0 : undefined,
      window, presets: [{ key: 'default', center: window.center, width: window.width }, ...(modality === 'CT' ? [{ key: 'brain', center: 40, width: 80 }, { key: 'lung', center: -600, width: 1500 }, { key: 'mediastinum', center: 40, width: 400 }, { key: 'bone', center: 400, width: 1800 }] : [])],
      invert: first.tags.get('00280004') === 'MONOCHROME1', cine: modality === 'US' && frames.length > 1, fps: 15,
      orient, unit: modality === 'CT' ? 'HU' : '', frame: cached(frames.length, (i) => frames[i]!),
      scanner: first.tags.get('00180060') ? `${first.tags.get('00180060')} kV` : undefined,
    });
  }
  series.sort((a, b) => a.number - b.number);
  const t = parsed[0]!.tags;
  return {
    study: {
      description: t.get('00081030') || series[0]!.description, date: prettyDate(t.get('00080020')), institution: t.get('00080080') ?? '',
      patient: { name: prettyName(t.get('00100010') ?? ''), id: t.get('00100020') ?? '', dob: prettyDate(t.get('00100030')), sex: t.get('00100040') },
      accession: t.get('00080050'), series, synthetic: false,
    },
    failed, compressed,
  };
}
