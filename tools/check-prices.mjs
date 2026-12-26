#!/usr/bin/env node
// Checks that every peso figure on the site comes from the app's price list.
// Usage: node tools/check-prices.mjs <path to eam/pricing.py>
//   1. reads PRICES from pricing.py (the dict literal, JSON apart from trailing commas)
//   2. every data-price / data-pcount element must show exactly the list value
//   3. every worked example (data-example-total / data-example-count) must equal its sum
//   4. no ₱ figure anywhere on a page that is not on the list (or a worked-example total)
//   5. the old 5.x figures are gone
// Exits 1 on any failure.
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const pyPath = process.argv[2];
if (!pyPath) { console.error('usage: node tools/check-prices.mjs <path to pricing.py>'); process.exit(2); }

const py = readFileSync(pyPath, 'utf8').replace(/\r\n/g, '\n');
const m = py.match(/^PRICES: dict\[str, Any\] = (\{[\s\S]*?\n\})\n/m);
if (!m) { console.error('PRICES literal not found in ' + pyPath); process.exit(2); }
const PRICES = JSON.parse(m[1].replace(/,(\s*[}\]])/g, '$1'));

const at = (o, p) => p.split('.').reduce((x, k) => (x && typeof x === 'object' ? x[k] : undefined), o);
const n = (p) => Number(at(PRICES, p)) || 0;
// Same rules as EXAMPLES in assets/site.js.
const EX = {};
EX['eam-extra'] = Math.max(0, 14 - n('eam.users'));
EX['eam'] = n('eam.site') + EX['eam-extra'] * n('eam.extra_user');
EX['construction'] = n('construction.first_site') + n('construction.extra_site');
EX['construction-3'] = n('construction.first_site') + 2 * n('construction.extra_site');
EX['safety-premium'] = Math.max(10, n('safety.premium_min_users')) * n('safety.premium_user');
EX['safety-parts'] = 10 * n('safety.core_user') + n('safety.pco') + n('safety.he') + n('safety.security');
EX['safety'] = Math.min(EX['safety-premium'], EX['safety-parts']) + 4 * n('safety.subcontractor');

const allowed = new Set([0]);
(function walk(o) { for (const v of Object.values(o)) { if (typeof v === 'number') allowed.add(v); else if (v && typeof v === 'object') walk(v); } })(PRICES);
for (const v of Object.values(EX)) allowed.add(v);

const decode = (s) => s.replace(/&#8369;/g, '₱').replace(/&#x20b1;/gi, '₱').replace(/&nbsp;/g, ' ');
const strip = (s) => s.replace(/<[^>]+>/g, '');
const num = (t) => Number(String(t).replace(/[^0-9.]/g, ''));
const fmt = (v) => '₱' + v.toLocaleString('en-US');

const errors = [];
const pages = readdirSync(root).filter((f) => f.endsWith('.html'));
const files = [...pages, 'README.md'];
let figures = 0, tagged = 0;
for (const f of files) {
  const raw = decode(readFileSync(join(root, f), 'utf8'));
  if (f.endsWith('.html')) {
    for (const t of raw.matchAll(/<(\w+)\b[^>]*\bdata-(price|pcount)="([^"]+)"[^>]*>([\s\S]*?)<\/\1>/g)) {
      tagged++;
      const v = at(PRICES, t[3]);
      const shown = strip(t[4]).trim();
      if (typeof v !== 'number') errors.push(`${f}: data-${t[2]}="${t[3]}" is not on the price list`);
      else if (t[2] === 'price' ? shown !== fmt(v) : shown !== String(v)) errors.push(`${f}: data-${t[2]}="${t[3]}" shows "${shown}", list says ${t[2] === 'price' ? fmt(v) : v}`);
    }
    for (const t of raw.matchAll(/<(\w+)\b[^>]*\bdata-example-(total|count)="([^"]+)"[^>]*>([\s\S]*?)<\/\1>/g)) {
      tagged++;
      const v = EX[t[3]];
      const shown = strip(t[4]).trim();
      if (v === undefined) errors.push(`${f}: unknown example "${t[3]}"`);
      else if (t[2] === 'total' ? shown !== fmt(v) : shown !== String(v)) errors.push(`${f}: example "${t[3]}" shows "${shown}", should be ${t[2] === 'total' ? fmt(v) : v}`);
    }
  }
  const text = f.endsWith('.html') ? strip(raw) : raw;
  for (const p of text.matchAll(/₱\s?([0-9][0-9,]*)/g)) {
    figures++;
    const v = num(p[1]);
    if (!allowed.has(v)) errors.push(`${f}: ₱${p[1]} is not on the price list`);
  }
  for (const old of ['₱20,000', '25 users', 'full ₱1,000', '₱31,250', '₱80,000 per month']) {
    if (text.includes(old)) errors.push(`${f}: old figure "${old}" still present`);
  }
}
const js = readFileSync(join(root, 'assets/site.js'), 'utf8');
if (!js.includes('/api/platform/pricing/public')) errors.push('assets/site.js: does not read /api/platform/pricing/public');
if (/data-live-price|\[data-plans\]/.test(js)) errors.push('assets/site.js: still uses data-live-price / [data-plans]');

if (errors.length) { console.error(errors.join('\n')); console.error(`\n${errors.length} problem(s).`); process.exit(1); }
console.log(`OK: ${files.length} files, ${figures} peso figures, ${tagged} tagged figures, all on the price list (${pyPath}).`);
