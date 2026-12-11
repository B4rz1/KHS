// Checks every locale has the same keys and placeholders as English (nested sections included).
import { readFileSync } from 'node:fs';
const load = (l) => JSON.parse(readFileSync(new URL(`../src/locales/${l}.json`, import.meta.url)));
const en = load('en');
const ph = (x) => (x.match(/{{\w+}}/g) || []).sort().join();
let bad = 0;
function walk(ref, other, path, l) {
  for (const k in ref) {
    const p = path ? `${path}.${k}` : k;
    if (typeof ref[k] === 'object') { walk(ref[k], other?.[k], p, l); continue; }
    const v = other?.[k];
    if (typeof v !== 'string' || !v.trim()) { console.log(`${l}: missing ${p}`); bad++; continue; }
    if (ph(ref[k]) !== ph(v)) { console.log(`${l}: placeholder mismatch in ${p}`); bad++; }
  }
}
for (const l of ['ckb', 'kmr', 'ar']) walk(en, load(l), '', l);
if (bad) process.exit(1);
console.log('Locales OK');
