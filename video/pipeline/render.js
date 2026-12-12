// Renders the stage frame by frame in Chrome and pipes JPEG frames into ffmpeg.
// node render.js stills <out-dir> <t1,t2,...>      still frames for checking
// node render.js video <out.mp4> [from] [to]        silent video (audio is mixed separately)
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const DIR = __dirname;

async function open() {
  const browser = await chromium.launch({ args: ['--allow-file-access-from-files', '--font-render-hinting=none'] });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => console.error('page error:', e.message));
  page.on('console', (m) => { if (m.type() === 'error') console.error('console:', m.text()); });
  await page.goto('file://' + path.join(DIR, 'stage.html'));
  const tl = JSON.parse(fs.readFileSync(path.join(DIR, 'timeline.json'), 'utf8'));
  await page.evaluate((t) => window.build(t), tl);
  return { browser, page, tl };
}

(async () => {
  const [mode, out, a, b] = process.argv.slice(2);
  const { browser, page, tl } = await open();
  if (mode === 'stills') {
    fs.mkdirSync(out, { recursive: true });
    for (const s of a.split(',')) {
      const t = parseFloat(s);
      await page.evaluate((x) => window.render(x), t);
      await page.screenshot({ path: path.join(out, `t${t.toFixed(2).padStart(7, '0')}.png`) });
    }
  } else {
    const fps = tl.fps;
    const from = a ? parseFloat(a) : 0, to = b ? parseFloat(b) : tl.duration;
    const n = Math.round((to - from) * fps);
    const ff = spawn('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-',
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '16', '-pix_fmt', 'yuv420p', '-r', String(fps), '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
    const t0 = Date.now();
    for (let i = 0; i < n; i++) {
      await page.evaluate((x) => window.render(x), from + i / fps);
      const buf = await page.screenshot({ type: 'jpeg', quality: 94 });
      if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
      if (i % 300 === 0) console.log(`frame ${i}/${n} (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
    }
    ff.stdin.end();
    await new Promise((r) => ff.on('close', r));
    console.log(`done: ${n} frames in ${((Date.now() - t0) / 1000).toFixed(0)} s -> ${out}`);
  }
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
