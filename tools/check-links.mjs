#!/usr/bin/env node
// Checks that every internal link on every page resolves: the file exists and, for
// "page.html#id" or "#id", the page has an element with that id. App links (/#/...),
// mailto:, tel: and external URLs are skipped. Usage: node tools/check-links.mjs
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const pages = readdirSync(root).filter((f) => f.endsWith('.html'));
const ids = {};
const src = {};
for (const p of pages) {
  src[p] = readFileSync(join(root, p), 'utf8');
  ids[p] = new Set([...src[p].matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]));
}
const errors = [];
let checked = 0;
for (const p of pages) {
  for (const m of src[p].matchAll(/\b(?:href|src|srcset)="([^"]+)"/g)) {
    for (const raw of m[0].startsWith('srcset') ? m[1].split(',').map((s) => s.trim().split(/\s+/)[0]) : [m[1]]) {
      let url = raw.replace(/&amp;/g, '&');
      if (/^(https?:|mailto:|tel:|data:|javascript:)/i.test(url) || url.startsWith('/#/') || url === '/' || url === '#') continue;
      checked++;
      let [path, hash] = url.split('#');
      path = path.split('?')[0];
      if (path.startsWith('/')) path = path.slice(1);
      const target = path === '' ? p : path;
      if (!existsSync(join(root, target))) { errors.push(`${p}: ${raw} -> missing file ${target}`); continue; }
      if (hash && target.endsWith('.html') && !(ids[target] && ids[target].has(hash))) errors.push(`${p}: ${raw} -> no id="${hash}" in ${target}`);
    }
  }
}
if (errors.length) { console.error(errors.join('\n')); console.error(`\n${errors.length} broken link(s).`); process.exit(1); }
console.log(`OK: ${pages.length} pages, ${checked} internal links and anchors resolve.`);
