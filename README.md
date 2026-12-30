# Messerschmidts Platform marketing website

Static site for **Messerschmidts Platform** (6.2.1): one Philippine-made, ERP-style product made of a free Base plus 13 modules, with Site Security as its own module. Main modules Maintenance (CMMS), Safety (HSSE) and Construction; other modules Procurement, Inventory, Document Control, Quality, Contracts, Fleet, Training, HR and Payroll, Finance and Accounting, and Plant Performance. The Base (free for everyone): Sign In and devices, People & Access, Sites & Projects, Staff, Manpower and Attendance, Numbering and signatures, Settings, E-mail and logs, Menu, Locations & Site Maps, Permits & Licences, Template Forms, Report an Incident. Wording says "module", never "app" (install/download wording excepted). The old product names (Messerschmidts EAM / Safety / Construction, Safety Monitoring) are retired; "EAM Engine" stays where it appears. Plain HTML, one CSS file and one JS file. No build step, no external CDNs, analytics or trackers; the one web font is self-hosted. All code is our own; the headline font is OFL-licensed (see Design notes).

## Pages

| File | Page |
|---|---|
| `index.html` | Home: one product, Messerschmidts Platform; hero (Safety Premium demo), three main module cards (Maintenance, Safety, Construction), `#modules` grid of the other modules with their prices, module screens tour, why, per-site billing note and price cards, Scanner APK download, contact |
| `eam.html` | Maintenance (CMMS) module (URL kept) |
| `safety.html` | Safety (HSSE) module (URL kept) |
| `construction.html` | Construction module (live since app release 4.13.0): `#turnover` covers turnover to Maintenance Document Control, unticking after turnover (read-only archive) and where a site starts; `#price` |
| `pricing.html` | Price list: `#billing` (how billing works), `#eam` main modules with worked examples and the Maintenance estimator, `#safety` parts table (`#rules`) and the Safety estimator, `#construction` table and the Construction estimator, `#modules` module and organisation tables, `#payment` |
| `industries.html` | Power plants first (`#solar`, `#power` for wind/hydro/geothermal/biomass/diesel, `#grid` for substations and transmission, `#records` for maintenance and DOLE safety records), then `#construction`, `#facilities`, `#manufacturing` |
| `about.html`, `contact.html`, `faq.html` | About, contact (form opens the visitor's e-mail app), FAQ |
| `privacy.html` | Privacy policy v1.2 (last updated 31 Dec 2026): RA 10173 first, then GDPR and California (CCPA/CPRA) sections; browser storage table, sharing, transfers, security and 72-hour breach notice, rights and response times, retention, children, change history |
| `terms.html` | Website terms of use v1.3 (last updated 31 Dec 2026): site rules, content ownership, third-party links, no warranty, liability, Philippine law with mediation / small claims / venue, subscription summary from the price list; the platform itself is governed by the in-app License Agreement |
| `disclaimer.html` | Disclaimer v1.2 (last updated 31 Dec 2026): accuracy, use, damages, other users, safety (RA 11058 / DOLE), weather and Day Ahead Nominations, regulatory reports (ERC / DOE / NGCP / IEMOP), permits lists (LGU), calculations (EVM, billing, tax) |
| `404.html` | Not-found page (uses root-relative links, so it works at any path) |
| `assets/site.css`, `assets/site.js`, `assets/logo.svg` | Shared styles, script, logo/favicon |
| `assets/screens/` | Real app screenshots with sample data (`<name>-1280|640.webp|jpg`) and `previews.json`, the manifest the slideshows read |
| `tools/capture-previews.mjs` | Regenerates the screenshots and the manifest from a built app server (see "App previews") |
| `tools/check-prices.mjs` | Price check: `node tools/check-prices.mjs <app repo>/overlay/server/eam/pricing.py` (see "Editing text and prices") |
| `tools/check-links.mjs` | Link check: every internal link and `#anchor` on every page resolves (`node tools/check-links.mjs`) |
| `favicon.ico`, `assets/apple-touch-icon.png` | Fallback favicon (16/32/48 px) and 180 px home-screen icon, drawn from the logo |

## Legal pages

The three legal pages are linked in every footer (Account column) and from the apps' sign-in page, Settings and LEGAL page. They carry no draft banner (removed 10 Nov 2026 at the owner's request); a review by a Philippine lawyer is still planned. When a page changes, update its version and "last updated" date (format: 25 Oct 2026) and add a row to its change history table. If the browser storage the apps use changes, update the table in `privacy.html`.

## Editing text and prices

Edit the HTML files directly; header and footer are repeated in each page, so change them in every file (search and replace).
Every figure from the price list is written as `<span data-price="<path>">&#8369;15,000</span>` (pesos) or `<span data-pcount="<path>">10</span>` (a plain number; `data-count` stays the counter animation), where `<path>` is the key in the app's `PRICES` (`overlay/server/eam/pricing.py`), for example `eam.site`, `construction.extra_site`, `site_modules.procurement.site`, `safety.premium_user`, `year_months`. Worked examples use `data-example-total="eam|construction|construction-3|safety-premium|safety-parts|safety"` and `data-example-count="eam-extra"`; their sums are `EXAMPLES` in `assets/site.js`. The meta descriptions and `ai.txt` are plain text. Always write pesos as `&#8369;` (₱), never `$`. After editing prices run `node tools/check-prices.mjs <pricing.py>`: it fails on any ₱ figure that is not on the list, any tagged figure that differs from it, any worked example that does not add up, and the old 5.x figures. Anything not on the list is "talk to us".

Current prices (the app's price list, `PRICES` in `overlay/server/eam/pricing.py`, release 6.2.1, list "2026-12b"). Per month, in pesos, Non-VAT; a year is billed as 11 months. Billing is per site and per module: each site pays only for the modules ticked for it.

- Free demos (owner, 2026-10-26): a new organisation picks the module it starts with at sign-up: Safety 14 days, Construction (with Safety) 7 days, Maintenance 7 days. The lengths live in one place, `TRIALS` at the top of `assets/site.js`; every `<span data-trial="safety|construction|eam">` reads it (`data-trial-fmt="day"` gives "14-day", `"n"` the bare number). If the subscriptions endpoint sends a top-level `trial_days` map (`{"eam":7,"construction":7,"safety":14}`), it wins over `TRIALS`; per-plan `trial_days` are used only once `PLAN_TRIAL_DAYS_LIVE` is set to `true`.
- Maintenance (CMMS): ₱15,000 per site, 10 users included, ₱750 per extra user. Small site ₱8,000 with 5 users: up to 5 MW (capacity confirmed by the Owner) or, without a registered capacity, up to 200 assets throughout the previous month.
- Construction: ₱50,000 for the first site (the earliest start among active Construction sites), ₱25,000 per extra site. Safety is included for up to 30 Safety users per site (own users, field workers and invited subcontractors), then ₱300 per user. Site Security and 6 modules (Procurement, Inventory, Document Control, Quality, Contracts, Finance and Accounting) are free on a Construction site. A site on Maintenance and Construction pays both until turnover.
- Safety (HSSE): Premium ₱1,000 per user (every part, minimum 5 users), or the parts alone: Core ₱700 per user, Pollution control ₱3,000 (2 users), Health & Emergency ₱1,500 (5 users), extra part user ₱700, Security ₱5,000 (15 guards, ₱50 per extra guard). A site pays the lower of Premium or its parts. Field worker ₱200 (own line, outside the lower of Premium or parts). Invited subcontractor ₱100. Site Security is also its own module for any site.
- Site modules per site (users included, each extra user): Procurement ₱2,500, Inventory ₱2,000, Document Control ₱2,000, Quality ₱1,500, Contracts ₱1,500, Fleet ₱3,000 (20 vehicles, ₱150 per extra vehicle), Training ₱1,000 (free with HR); each with 2 users, ₱150 per extra seat. All 7 as one pack ₱10,000 (3 users, ₱500 per extra user). Plant Performance ₱6,000 per site. Site Security ₱5,000 per site (15 guards, ₱50 per extra guard), its own module for any site.
- Per organisation: HR and Payroll ₱8,000 (50 employees, ₱99 per extra employee); Finance and Accounting ₱5,000 (3 users, ₱300 per extra user).
- Multi-site discount: 10% from 5 billed sites, 15% from 10; only sites with ₱5,000 or more in site fees count; site fees only (not per-user extras, Safety users, HR and Payroll, Finance and Accounting).
- Existing customers (subscribed before version 6.2.1 (31 Dec 2026)) keep the "2026-12" list until they are moved.
- Where a site starts: any site can add any module: a site started in Maintenance can add Construction and Safety too, and a site started in Construction or Safety can add the other two and any module. After turnover, unticked modules become a read-only archive (not billed).
- Not on the list (talk to us): own-server hosting, bigger quotes, app-part prices, an "HR only" price, a 6-module pack, a Maintenance + Construction discount.
- Payment: GCash, Maya, cards, QR Ph and online banking through PayMongo, and USDT on TRON (detected automatically). Payments are verified automatically by the system and the subscription activates instantly, with no manual confirmation.
- Renewal: an administrator subscribes or renews in Settings > Subscription; the platform reminds administrators by e-mail and with a banner 7, 3 and 1 days before the free demo or paid month ends.

## Live prices from the server

`assets/site.js` requests `GET {API}/api/platform/pricing/public`, where `{API}` is the `content` of `<meta name="msm-api" content="">` in each page (empty = same origin). Expected JSON:

```json
{"currency":"PHP","period":"month","year_months":11,"note":"Non-VAT. Prices carry no VAT.",
 "prices":{"eam":{"site":15000,"users":10,"extra_user":750},"construction":{"first_site":50000,"extra_site":25000},"...":"..."},
 "lines":["..."]}
```

`prices` is the app's `PRICES`. If it has numbers at `eam.site`, `construction.first_site` and `safety.premium_user`, every `data-price` / `data-pcount` element, every worked example and the three estimators (Maintenance `#calc-eam`, Safety `#calc`, Construction `#calc-build`) are updated from it, with `textContent` only. If the request fails, times out (6 s) or returns something else, the static figures stay (they are the same list). The estimators follow the bill's rules: Maintenance = sites × (site + extra users × extra user); Construction = first site + extra sites × extra site; Safety per site = the lower of Premium (minimum users) or the parts, plus subcontractors, and ₱0 on a Construction site.

The older `GET {API}/api/platform/subscriptions/public` is still read, but only for `payment_methods` (`[{"name":"GCash","kind":"ewallet"}, ...]`; the items of `<ul data-pay-methods>` are replaced with the names grouped by `kind`: `ewallet`, `card`, `qr`, `bank`, `crypto`) and the top-level `trial_days` map. Its plans and prices are no longer used. When the site is on a different origin than the API, the server must allow CORS for both endpoints.

## Sign-in and sign-up links

"Sign in" links go to `/` and "Start free demo" / "Request an account" to `/#/account/signup`, which assumes the site is served by the same host as the application. If the site is hosted elsewhere, set `<meta name="msm-app" content="https://messerschmidts.online">` and the script rewrites those links (`data-app-link`).

## Hosting (free)

- **Any static host** (GitHub Pages, Cloudflare Pages, Netlify free tier, etc.): upload this folder as-is; set `msm-api` and `msm-app` to the application's address. Configure `404.html` as the not-found page if the host asks.
- **Behind the same server** as the application: serve this folder as static files (for example at `www.messerschmidts.online`, or at the root with the app's paths routed separately). Leave both meta tags empty.
- Local preview: `python3 -m http.server 8080` in this folder, then open http://localhost:8080/.

## App previews (slideshows)

Every app's real screens run as a slideshow: on the home page (one per app, behind the Maintenance / Safety / Construction switcher), on `eam.html#screens`, `safety.html#permits` and `construction.html#dashboard`. The slides come from **`assets/screens/previews.json`**, read by `assets/site.js` at load:

```json
{"version":1,"captured":"2026-11-01","source":"Messerschmidts 4.19.3 demo organisation with sample data; ...",
 "apps":{"eam":{"label":"Maintenance","short":"Assets, PM and work orders",
   "slides":[{"file":"eam-dashboard","title":"Operations dashboard","alt":"Screenshot with sample data: ...","width":1280,"height":800,"captured":"2026-11-01"}]}}}
```

Each `file` has four images next to it: `<file>-1280.webp`, `<file>-640.webp`, `<file>-1280.jpg`, `<file>-640.jpg`. The HTML holds the first slide of each show as a plain picture, so without JS (or if the manifest cannot be read) one real screen still shows. Slides after the first load only when needed. The show follows the WAI-ARIA carousel pattern: it moves on every 5 s, pauses on hover and while focus is inside, has a stop/start button, previous/next, one button per slide and swipe on touch screens, and never moves by itself under `prefers-reduced-motion`. A picture marked `data-preview="app/file"` (the home "Every site on one screen" band) takes its alt text from the manifest too. Frames show an "Online" pill and no visible caption; the alt text of every screenshot still says it shows sample data. `captured` is kept in the manifest for reference but not displayed.

**Refreshing after an app release** (no HTML edits):

```sh
node tools/capture-previews.mjs --server <built app>/eam-safety/server --python <python with the app's requirements> --label "Platform 6.0.0"
```

The script starts the built server on a free 127.0.0.1 port with a new temporary data folder (`HSE_SMTP_*` and `PAYMONGO_*` removed from its environment), creates a demo organisation with the demo loader and turns on all modules (as the console's NEW DEMO does), loads the Safety and Construction sample projects and gives every site sample numbering codes (so the Admin-only "numbering is not set up" banner stays away), signs in with the demo's own sample account (6.0.0: the first sign-in registers the browser, no activation code), captures 9 screens (EAM: dashboard, work orders, asset register; Safety: permit board, My Day, ID card; Construction: S-curve, transmittals, deliveries) in headless Chrome at 1280x800 @2x, blurs the demo organisation's name, the signed-in user's name and every e-mail address before each shot (`BLUR` in the script: known selectors plus a walk over every text node, select, input, shadow root and same-origin frame; elements are marked and get `filter: blur(6px)`, never fixed coordinates), encodes them in the browser as webp and jpg at 1280 and 640 px, writes `previews.json` with the capture date, then stops the server and deletes the temporary data and Chrome profile. The browser may only reach 127.0.0.1. It needs Node 22+, Python with the app's requirements, and Chrome, Chromium or Edge (`--chrome <path>` if not found); it installs nothing. The screens, their alt texts and titles live in `PLAN` at the top of the script: alt texts only name what the demo seed always contains. Check the new images before committing (no readable organisation name, user name or e-mail), then bump `?v=` on `site.css`/`site.js` only if those files changed.

**In CI on each app release** (not set up): a job in the app repository's release workflow builds the server, checks out this website repository with a token that may push to it (for example a fine-grained personal access token or GitHub App token with *Contents: read and write* and *Pull requests: read and write* on this repository only, stored as a secret such as `WEBSITE_REPO_TOKEN`), runs the script with `--label <release>`, and opens a pull request with the changed `assets/screens/` files for review. Headless Chrome is preinstalled on GitHub's Ubuntu runners.

## Design notes (v10, Nov 2026)

v10 restores the v2 "livelier" design (below) on all 13 pages and drops v3-v9's canvas stage, globe and HUD. On top of v2: the apps' short descriptions everywhere (Maintenance "Assets, PM and work orders", Safety "Permits, people and gates", Construction "Project control") in the nav, the home product cards, the diagram and the product heroes; current flowing along the home single-line diagram; the app preview slideshows and the home product switcher; the FAQ finder; and the accessibility floor: one 3px focus ring with a 3px gap, 44px targets (footer links, small buttons, slideshow controls), 16px between stacked actions, forced-colours rules, reduced motion, no layout shift.

## Design notes (v2, Oct 2026)

The look is an "energised single-line diagram": grid-navy chrome, high-vis amber for action, cyan for Maintenance, emerald for Safety, rebar rust and hazard stripes for Construction. Display type is **Barlow Semi Condensed Bold** by The Barlow Project Authors (github.com/jpt/barlow), licensed under the **SIL Open Font License 1.1** (`assets/fonts/OFL.txt`). It is self-hosted as a Latin subset, `assets/fonts/BarlowSemiCondensed-Bold-latin.woff2` (about 20 KB: Basic Latin, Latin-1, dashes, curly quotes, bullet, ellipsis), loaded with `font-display: swap` and preloaded on every page. Barlow has no peso sign, so the browser draws ₱ from the fallback font. Fallbacks: Bahnschrift and other condensed system faces. Body is the system UI font. No CDNs.

- **Tokens** live at the top of `assets/site.css` (colours, light and dark via `prefers-color-scheme`) plus a type scale in the v2 block (`--fs-*`, `--amber-ink` for amber lines/text on light surfaces). The header, heroes, CTA bands and `.chrome` sections are always navy.
- **One moment per page.** Home: a sun travelling a dotted arc over a PV array with a glint (`.hero-sky`, `.hero-pv`) and the energised busbar of key facts (`.bus-stats`, counters via `data-count`). Elsewhere the existing single-line hero art.
- **App screens** are illustrative HTML/SVG mock-ups with sample data, always captioned as such: Maintenance day-ahead nomination (`.screen-eam`, on Home and `eam.html#forecast`), Safety permit board (`.screen-safety`, Home and `safety.html#permits`), Construction S-curve (`.screen-build`, Home and `construction.html#dashboard`). They draw themselves once in view (`data-inview`). The Home tour is a WAI-ARIA tab set (`data-tabs`); without JS all three panels show.
- **Plans**: the featured plan has a slowly turning charged edge (`@property --ang`). Construction has a site estimator on `pricing.html` (`#calc-build`), reading the price list.
- **Demo paths**: `contact.html?topic=eam|safety|construction|modules|pricing|server|support` preselects the form topic (Maintenance (CMMS) / Safety (HSSE) demo / Construction / Other modules / ...); demo buttons above the form do the same. Legal pages end with a small "Looking for the apps?" strip.
- **Motion** is always inside `prefers-reduced-motion: no-preference`; the default CSS state is the finished picture, so with reduced motion or no JS everything simply shows.
- Weight: CSS ~87 KB, JS ~28 KB, uncompressed; GitHub Pages serves them gzipped.

## Checks

Pages are responsive down to 360 px, have landmarks, skip link, visible focus styles, light/dark themes via `prefers-color-scheme`, and print in light colours (header and interactive parts hidden, FAQ answers expanded).
