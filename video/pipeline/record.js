// Records real KHS screens (Sorani, demo data) with Chrome's screencast: crisp JPEG frames with
// wall-clock timestamps, plus "marks" (time + on-screen box) placed just before each action.
// Usage: node record.js <scene> [<scene> ...]   Output: rec/<scene>/{f000123.jpg, index.json}
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const BASE = process.env.KHS_URL || 'http://127.0.0.1:3000';
const OUT = path.join(__dirname, 'rec');
const PHONE = { width: 390, height: 844, dsf: 2 };
const DESK = { width: 1280, height: 800, dsf: 1.5 };

async function post(p, body) {
  const r = await fetch(BASE + '/api' + p, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error(`${p} ${r.status} ${await r.text()}`);
  return r.json();
}
const patient = async () => { await post('/auth/patient/otp', { identifier: '1979 4832 0177 65' }); return post('/auth/patient/verify', { identifier: '1979 4832 0177 65', code: '123456' }); };
const staff = (lic) => post('/auth/clinician/login', { licenceNumber: lic, password: 'khs-demo', code: '123456' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---- scene scripts -------------------------------------------------------------------------
const SCENES = {
  citizen: {
    device: PHONE, tokens: patient, start: '/patient', ready: 'بەوار لوقمان',
    async run({ page, mark, note, tap, settle }) {
      await settle(1200);
      await mark('home', page.getByText('بەوار لوقمان').first());
      await settle(1400);
      await mark('book', page.getByText('گرتنی نۆرە').first());
      await tap(page.getByText('گرتنی نۆرە').first());
      await page.getByText('دەتەوێت بچیتە کوێ؟').first().waitFor();
      await settle(900);
      await tap(page.getByText('تایبەت', { exact: true }).first());
      await settle(1500);
      await mark('record', page.getByText('تۆمار', { exact: true }).last());
      await tap(page.getByText('گەڕانەوە').first());
      await settle(500);
      await tap(page.getByText('تۆمار', { exact: true }).last());
      await page.getByText('پیشاندانی کارتی فریاکەوتن').first().waitFor();
      await settle(1600);
      await mark('card', page.getByText('پیشاندانی کارتی فریاکەوتن').first());
      await tap(page.getByText('پیشاندانی کارتی فریاکەوتن').first());
      await page.getByText('کارتی فریاکەوتنی KHS').first().waitFor();
      await settle(700);
      await note('card-open', page.getByText('کارتی فریاکەوتنی KHS').first());
      await settle(1700);
    },
  },
  doctor: {
    device: DESK, tokens: () => staff('KRG-MD-20417'), start: '/clinician', ready: 'کلینیکی داهاتوو',
    async run({ page, mark, tap, settle, type }) {
      await settle(1000);
      const search = page.getByPlaceholder(/ناسنامەی KHS/).first();
      await mark('search', search);
      await type(search, 'KH-100234');
      await page.getByText('بەوار لوقمان').first().waitFor();
      await settle(700);
      await tap(page.getByText('بەوار لوقمان').first());
      await page.getByText(/هەستیاری:/).first().waitFor();
      await settle(1600);
      await mark('allergy', page.getByText(/هەستیاری:/).first());
      await settle(2200);
      await mark('rx', page.getByText('ڕەچەتە بنووسە').first());
      await tap(page.getByText('ڕەچەتە بنووسە').first());
      await settle(900);
      await page.keyboard.press('Tab').catch(() => {});
      const med = page.locator('input').nth(1);
      await med.click();
      await page.keyboard.type('Amlodipine 5mg tablets', { delay: 55 });
      await settle(1300);
      const cancel = () => page.getByText('هەڵوەشاندنەوە', { exact: true }).last();
      await tap(cancel());
      await settle(500);
      await mark('lab', page.getByText('داواکردنی پشکنین').first());
      await tap(page.getByText('داواکردنی پشکنین').first());
      await settle(2000);
      await tap(cancel());
      await settle(500);
      await mark('refer', page.getByText('ڕەوانەکردن', { exact: true }).first());
      await tap(page.getByText('ڕەوانەکردن', { exact: true }).first());
      await settle(2400);
    },
  },
  hospital: {
    device: DESK, tokens: () => staff('KRG-MD-30115'), start: '/clinician/emergency', ready: 'بەشی فریاکەوتن',
    async run({ page, mark, note, tap, settle, scroll }) {
      await settle(1200);
      await mark('board', page.getByText('بەشی فریاکەوتن').first());
      await settle(1500);
      await mark('triage', page.getByText('پۆلێنکردن', { exact: true }).first());
      await tap(page.getByText('پۆلێنکردن', { exact: true }).first());
      await settle(700);
      await scroll(170, 12, 30, { x: 500, y: 600 });
      await settle(400);
      await note('triage-open', page.getByText('پلەی پۆلێنکردن').first());
      await settle(1700);
      await mark('wards', page.getByText('هۆڵ و جێگاکان').first());
      await tap(page.getByText('هۆڵ و جێگاکان').first());
      await settle(2600);
    },
  },
  ministry: {
    device: DESK, tokens: () => staff('KRG-MOH-00001'), start: '/ministry', ready: 'تێڕوانینی تەندروستی هەرێمی کوردستان',
    async run({ page, mark, note, tap, settle }) {
      await settle(1200);
      await mark('overview', page.getByText('تێڕوانینی تەندروستی هەرێمی کوردستان').first());
      await settle(1500);
      await mark('erbil', page.getByText('هەولێر', { exact: true }).first());
      await tap(page.getByText('هەولێر', { exact: true }).first());
      await settle(2200);
      await mark('meds', page.getByText('تۆماری دەرمان').first());
      await tap(page.getByText('تۆماری دەرمان').first());
      await page.getByText('کشێنراوە', { exact: true }).first().waitFor();
      await settle(700);
      await page.locator('input').first().click();
      await page.keyboard.type('KMCA-1191', { delay: 70 });
      await page.getByText('B1191A').first().waitFor();
      await settle(500);
      await note('recall', page.getByText('B1191A').first());
      await settle(2400);
    },
  },
  privacy: {
    device: PHONE, tokens: patient, start: '/patient/sharing', ready: 'کێ ئێستا دەتوانێت تۆمارەکەت ببینێت',
    async run({ page, mark, tap, settle, scroll }) {
      await settle(1200);
      await mark('who', page.getByText('کێ ئێستا دەتوانێت تۆمارەکەت ببینێت').first());
      await settle(1800);
      await scroll(420, 14, 30, { x: 195, y: 500 });
      await settle(1200);
      await mark('glass', page.getByText('دەستگەیشتنی فریاکەوتن').first());
      await page.getByText('دەستگەیشتنی فریاکەوتن').first().scrollIntoViewIfNeeded().catch(() => {});
      await settle(1800);
      await mark('log', page.getByText('کێ تۆمارەکەمی کردووەتەوە').first());
      await tap(page.getByText('کێ تۆمارەکەمی کردووەتەوە').first());
      await settle(2600);
    },
  },
};

// ---- recorder ------------------------------------------------------------------------------
async function record(browser, id) {
  const sc = SCENES[id];
  const dir = path.join(OUT, id);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  const tokens = await sc.tokens();
  const ctx = await browser.newContext({ viewport: { width: sc.device.width, height: sc.device.height }, deviceScaleFactor: sc.device.dsf, locale: 'ckb', hasTouch: sc.device === PHONE });
  await ctx.addInitScript(([t]) => {
    localStorage.setItem('khs.language', 'ckb');
    localStorage.setItem('khs.session', t);
    localStorage.setItem('khs.cookies', JSON.stringify({ essential: true, preferences: false, analytics: false }));
    localStorage.setItem('khs.introOff', '1');
    localStorage.setItem('khs.installHintOff', '1');
  }, [JSON.stringify(tokens)]);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.warn(`[${id}] page error: ${e.message}`));
  await page.goto(BASE + sc.start, { waitUntil: 'networkidle' });
  await page.getByText(sc.ready).first().waitFor({ timeout: 20000 });
  await sleep(1500);

  const cdp = await ctx.newCDPSession(page);
  const frames = [];
  let n = 0;
  cdp.on('Page.screencastFrame', async (f) => {
    const file = `f${String(n++).padStart(6, '0')}.jpg`;
    fs.writeFileSync(path.join(dir, file), Buffer.from(f.data, 'base64'));
    frames.push({ t: f.metadata.timestamp, file });
    cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {});
  });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, everyNthFrame: 1, maxWidth: Math.round(sc.device.width * sc.device.dsf), maxHeight: Math.round(sc.device.height * sc.device.dsf) });
  await sleep(400);
  const t0 = frames.length ? frames[0].t : Date.now() / 1000;
  const marks = [];
  const taps = [];
  const box = async (loc) => { try { return loc ? await loc.boundingBox({ timeout: 3000 }) : null; } catch { return null; } };
  const api = {
    page,
    settle: (ms) => sleep(ms),
    mark: async (name, loc) => { marks.push({ name, t: Date.now() / 1000 - t0, box: await box(loc) }); },
    boxOf: box,
    note: async (name, loc) => { marks.push({ name, t: Date.now() / 1000 - t0, box: await box(loc), note: true }); },
    tap: async (loc) => { await loc.scrollIntoViewIfNeeded().catch(() => {}); const bb = await box(loc); if (bb) taps.push({ t: Date.now() / 1000 - t0, x: bb.x + bb.width / 2, y: bb.y + bb.height / 2 }); await loc.click(); await page.evaluate(() => document.activeElement && document.activeElement.blur && document.activeElement.blur()); },
    scroll: async (dy, steps = 12, ms = 28, at) => { if (at) await page.mouse.move(at.x, at.y); for (let i = 0; i < steps; i++) { await page.mouse.wheel(0, dy / steps); await sleep(ms); } },
    type: async (loc, text) => { await loc.click(); await page.keyboard.type(text, { delay: 85 }); },
  };
  try { await sc.run(api); } catch (e) { await page.screenshot({ path: path.join(OUT, `${id}-error.png`) }); await ctx.close(); throw new Error(`[${id}] ${e.message.split('\n')[0]}`); }
  marks.push({ name: 'end', t: Date.now() / 1000 - t0, box: null });
  await cdp.send('Page.stopScreencast');
  await sleep(300);
  const list = frames.map((f) => ({ t: +(f.t - t0).toFixed(4), file: f.file })).filter((f) => f.t >= -0.5);
  fs.writeFileSync(path.join(dir, 'index.json'), JSON.stringify({ id, viewport: { width: sc.device.width, height: sc.device.height }, dsf: sc.device.dsf, device: sc.device === PHONE ? 'phone' : 'browser', frames: list, marks, taps }, null, 1));
  const dur = marks[marks.length - 1].t;
  console.log(`[${id}] ${list.length} frames over ${dur.toFixed(1)} s (${(list.length / dur).toFixed(1)} fps avg); marks: ${marks.map((m) => `${m.name}@${m.t.toFixed(1)}`).join(' ')}`);
  await ctx.close();
}

(async () => {
  const ids = process.argv.slice(2);
  // One browser per scene, with a real device scale factor so the screencast frames are full resolution.
  for (const id of ids.length ? ids : Object.keys(SCENES)) {
    const browser = await chromium.launch({ args: [`--force-device-scale-factor=${SCENES[id].device.dsf}`] });
    await record(browser, id);
    await browser.close();
  }
})().catch((e) => { console.error(e); process.exit(1); });
