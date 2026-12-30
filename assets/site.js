/* Messerschmidts Platform marketing site - shared script.
   No dependencies, no trackers. Everything degrades to static content without JS. */
(function () {
  'use strict';
  var doc = document;
  doc.documentElement.classList.add('js');

  function meta(name) {
    var m = doc.querySelector('meta[name="' + name + '"]');
    return m ? (m.getAttribute('content') || '').trim().replace(/\/+$/, '') : '';
  }

  function el(tag, attrs, text) {
    var n = doc.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    }
    if (text !== undefined && text !== null) n.textContent = String(text);
    return n;
  }

  /* A number from an attribute or server value; falls back only when the
     value is missing or not a finite number (0 is a valid price). */
  function numOr(v, fallback) {
    if (v === null || v === undefined || (typeof v === 'string' && v.trim() === '')) return fallback;
    var n = Number(v);
    return isFinite(n) && n >= 0 ? n : fallback;
  }

  /* ---------- Free trial lengths: the one place to change them ----------
     A new organisation picks one app at sign-up. Every [data-trial="app"] on the
     site reads its length from here; data-trial-fmt: "days" (default) = "14 days",
     "Days" = "14 Days" (title-case headline), "day" = "14-day", "n" = "14". The HTML keeps the same values for no-JS. */
  var TRIALS = { eam: 7, construction: 7, safety: 14 };

  function trialText(app, fmt) {
    var n = TRIALS[app];
    if (!(n > 0)) return null;
    if (fmt === 'day') return n + '-day';
    if (fmt === 'n') return String(n);
    if (fmt === 'Days') return n + (n === 1 ? ' Day' : ' Days');
    return n + (n === 1 ? ' day' : ' days');
  }

  /* Trial days from the public prices endpoint win over TRIALS when it sends them:
     a top-level map { "trial_days": { "eam": 7, "construction": 7, "safety": 14 } }.
     Per-plan trial_days are read too once PLAN_TRIAL_DAYS_LIVE is true; it stays
     false while the endpoint still reports the old trials (30 / 0 / 30 on 2026-10-26). */
  var PLAN_TRIAL_DAYS_LIVE = false;

  function applyServerTrials(data, plans) {
    var seen = {}, changed = false;
    function take(app, v) {
      var n = Number(v);
      if (!Object.prototype.hasOwnProperty.call(TRIALS, app) || seen[app] || !isFinite(n) || n < 1 || n > 365) return;
      seen[app] = true;
      if (TRIALS[app] !== Math.round(n)) { TRIALS[app] = Math.round(n); changed = true; }
    }
    var map = data && data.trial_days;
    if (map && typeof map === 'object') {
      Object.keys(map).forEach(function (k) { take(k, map[k]); });
    } else if (PLAN_TRIAL_DAYS_LIVE) {
      (plans || []).forEach(function (p) { take(p.app, p.trial_days); });
    }
    if (changed) initTrials();
  }

  function initTrials() {
    doc.querySelectorAll('[data-trial]').forEach(function (n) {
      var t = trialText(n.getAttribute('data-trial'), n.getAttribute('data-trial-fmt'));
      if (t) n.textContent = t;
    });
  }

  function peso(n) {
    var v = Number(n);
    if (!isFinite(v)) return '';
    var opts = v % 1 === 0 ? { maximumFractionDigits: 0 } : { minimumFractionDigits: 2, maximumFractionDigits: 2 };
    return '₱' + v.toLocaleString('en-PH', opts);
  }

  /* ---------- Mobile navigation ---------- */
  function initNav() {
    var btn = doc.querySelector('.nav-toggle');
    var nav = doc.getElementById('site-nav');
    if (!btn || !nav) return;
    btn.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    doc.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('open')) {
        nav.classList.remove('open');
        btn.setAttribute('aria-expanded', 'false');
        btn.focus();
      }
    });
  }

  /* ---------- App links (sign in / sign up) ----------
     <meta name="msm-app" content="https://app.example"> prefixes links marked
     data-app-link when the site is hosted apart from the application. */
  function initAppLinks() {
    var base = meta('msm-app');
    if (!base) return;
    doc.querySelectorAll('a[data-app-link]').forEach(function (a) {
      a.setAttribute('href', base + a.getAttribute('data-app-link'));
    });
  }

  /* ---------- The price list (Messerschmidts Platform 6.0.0) ----------
     The website shows the app's own price list (server: eam/pricing.py PRICES), the figures the bill lines use.
     Every figure on a page is an element with data-price="<path in PRICES>" (shown as ₱) or
     data-pcount="<path>" (a plain number; data-count is the counter animation), written into the HTML.
     GET {API}/api/platform/pricing/public answers {currency, period, year_months, note, prices: PRICES, lines: [...]};
     its prices replace the static figures. If the request fails, times out (6 s) or returns something unexpected,
     the static figures stay (they are the same list). Worked examples (data-example-total / data-example-count)
     and the estimators are computed from the same list, by the bill's rules. */
  var PRICES = null;

  function at(obj, path) {
    return String(path).split('.').reduce(function (o, k) {
      return o && typeof o === 'object' && Object.prototype.hasOwnProperty.call(o, k) ? o[k] : undefined;
    }, obj);
  }
  function put(obj, path, v) {
    var keys = String(path).split('.');
    var o = obj;
    keys.slice(0, -1).forEach(function (k) { if (!o[k] || typeof o[k] !== 'object') o[k] = {}; o = o[k]; });
    o[keys[keys.length - 1]] = v;
  }
  function figure(t) {
    var s = String(t || '');
    var v = Number(s.replace(/[^0-9.]/g, ''));
    return s.replace(/[^0-9]/g, '') && isFinite(v) ? v : undefined;
  }
  // The page's own (static) figures as a price list, so the estimators work without the server.
  function staticPrices() {
    var out = {};
    doc.querySelectorAll('[data-price],[data-pcount]').forEach(function (n) {
      var path = n.getAttribute('data-price') || n.getAttribute('data-pcount');
      var v = figure(n.textContent);
      if (v !== undefined && at(out, path) === undefined) put(out, path, v);
    });
    return out;
  }
  function n0(v, d) { v = Number(v); return isFinite(v) ? v : d; }

  var EXAMPLES = {
    // one Maintenance site with 14 users
    'eam-extra': function (P) { return Math.max(0, 14 - n0(at(P, 'eam.users'), 0)); },
    'eam': function (P) { return n0(at(P, 'eam.site'), 0) + EXAMPLES['eam-extra'](P) * n0(at(P, 'eam.extra_user'), 0); },
    // two Construction sites, and three
    'construction': function (P) { return n0(at(P, 'construction.first_site'), 0) + n0(at(P, 'construction.extra_site'), 0); },
    'construction-3': function (P) { return n0(at(P, 'construction.first_site'), 0) + 2 * n0(at(P, 'construction.extra_site'), 0); },
    // one Safety site: 10 users, PCO (2 users), Health & Emergency (5 users), Security (15 guards), 4 subcontractors
    'safety-premium': function (P) { return Math.max(10, n0(at(P, 'safety.premium_min_users'), 0)) * n0(at(P, 'safety.premium_user'), 0); },
    'safety-parts': function (P) {
      return 10 * n0(at(P, 'safety.core_user'), 0) + n0(at(P, 'safety.pco'), 0) + n0(at(P, 'safety.he'), 0) + n0(at(P, 'safety.security'), 0);
    },
    'safety': function (P) {
      return Math.min(EXAMPLES['safety-premium'](P), EXAMPLES['safety-parts'](P)) + 4 * n0(at(P, 'safety.subcontractor'), 0);
    }
  };

  function showPrices(P) {
    doc.querySelectorAll('[data-price]').forEach(function (n) {
      var v = at(P, n.getAttribute('data-price'));
      if (typeof v === 'number' && isFinite(v)) n.textContent = peso(v);
    });
    doc.querySelectorAll('[data-pcount]').forEach(function (n) {
      var v = at(P, n.getAttribute('data-pcount'));
      if (typeof v === 'number' && isFinite(v)) n.textContent = String(v);
    });
    doc.querySelectorAll('[data-example-total],[data-example-count]').forEach(function (n) {
      var key = n.getAttribute('data-example-total') || n.getAttribute('data-example-count');
      if (!EXAMPLES[key]) return;
      var v = EXAMPLES[key](P);
      if (isFinite(v)) n.textContent = n.hasAttribute('data-example-total') ? peso(v) : String(v);
    });
  }

  function validPrices(p) {
    return p && typeof p === 'object' && p.eam && typeof p.eam.site === 'number' && p.construction &&
      typeof p.construction.first_site === 'number' && p.safety && typeof p.safety.premium_user === 'number';
  }

  function getJson(path) {
    var ctrl = window.AbortController ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 6000);
    return fetch(meta('msm-api') + path, { headers: { Accept: 'application/json' }, credentials: 'omit', signal: ctrl ? ctrl.signal : undefined })
      .then(function (r) { clearTimeout(timer); if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); },
        function (e) { clearTimeout(timer); throw e; });
  }

  function initPrices() {
    PRICES = staticPrices();
    if (!doc.querySelector('[data-price],[data-pcount]') || !window.fetch) return;
    getJson('/api/platform/pricing/public')
      .then(function (data) {
        if (!data || !validPrices(data.prices)) return;   // keep the static figures
        PRICES = data.prices;
        showPrices(PRICES);
        updateCalc();
        updateCalcEam();
        updateCalcBuild();
        doc.querySelectorAll('[data-plans-status]').forEach(function (s) {
          s.textContent = 'Prices shown are the current price list from our server.';
        });
      })
      .catch(function () { /* keep the static figures */ });
  }

  /* Payment methods from the server: [{name, kind}], grouped by kind (names only). The older plans list
     (/api/platform/subscriptions/public) is read for these names and the sign-up trial lengths only;
     prices come from the price list above. */
  var PAY_KINDS = [['ewallet', 'E-wallets:'], ['card', 'Cards:'], ['qr', 'QR:'], ['bank', 'Banks:'], ['crypto', 'Crypto:']];
  function renderPayMethods(methods) {
    if (!Array.isArray(methods) || !methods.length) return;
    var lists = doc.querySelectorAll('ul[data-pay-methods]');
    if (!lists.length) return;
    var groups = PAY_KINDS.map(function (k) {
      var names = methods.filter(function (m) {
        return m && typeof m === 'object' && m.kind === k[0] && typeof m.name === 'string' && m.name.trim();
      }).map(function (m) { return m.name.trim(); });
      return [k[1], names];
    }).filter(function (g) { return g[1].length; });
    if (!groups.length) return; // keep static list
    lists.forEach(function (ul) {
      while (ul.firstChild) ul.removeChild(ul.firstChild);
      groups.forEach(function (g) {
        var li = el('li');
        li.appendChild(el('b', null, g[0]));
        li.appendChild(doc.createTextNode(' ' + g[1].join(', ')));
        ul.appendChild(li);
      });
    });
  }

  function initPayMethods() {
    if ((!doc.querySelector('[data-pay-methods]') && !doc.querySelector('[data-trial]')) || !window.fetch) return;
    getJson('/api/platform/subscriptions/public')
      .then(function (data) {
        if (!data || typeof data !== 'object') return;
        renderPayMethods(data.payment_methods);
        applyServerTrials(data, Array.isArray(data.plans) ? data.plans : []);
      })
      .catch(function () { /* keep the static list */ });
  }

  /* ---------- Estimators (the same rules as the bill: eam/pricing.py quote) ---------- */
  function num(id) {
    var i = doc.getElementById(id);
    var v = i ? parseInt(i.value, 10) : 0;
    return isFinite(v) && v > 0 ? Math.min(v, 100000) : 0;
  }
  function ticked(id) { var i = doc.getElementById(id); return !!(i && i.checked); }
  function p(path) { return n0(at(PRICES, path), 0); }
  function plural(n, word) { return n + ' ' + word + (n === 1 ? '' : 's'); }
  // Safety, one site: the LOWER of Premium (every part, minimum users) or the parts bought alone; subcontractors on top.
  // Field workers are billed on their own line, outside the lower of Premium or the parts.
  // A Construction site: Safety is included for up to construction.safety_users users (own users, field workers and
  // invited subcontractors all count), then construction.extra_safety_user per user.
  function updateCalc() {
    var calc = doc.getElementById('calc');
    if (!calc || !PRICES) return;
    var u = num('calc-users'), s = num('calc-subs'), fw = num('calc-fw');
    var lines;
    if (ticked('calc-cx')) {
      var inc = p('construction.safety_users');
      var all = u + s + fw;
      var over = Math.max(0, all - inc);
      lines = [['Safety on a Construction site, ' + plural(Math.min(all, inc), 'user') + ' (included)', 0],
        [plural(over, 'user') + ' over ' + inc + ' × ' + peso(p('construction.extra_safety_user')), over * p('construction.extra_safety_user')]];
    } else {
      var guards = ticked('calc-sec') ? num('calc-guards') : 0;
      var guardExtra = Math.max(0, guards - p('safety.guards')) * p('safety.extra_guard');
      var min = p('safety.premium_min_users');
      var premium = Math.max(u, min) * p('safety.premium_user') + guardExtra;
      var parts = u * p('safety.core_user');
      if (ticked('calc-pco')) parts += p('safety.pco') + Math.max(0, num('calc-pco-users') - p('safety.pco_users')) * p('safety.extra_part_user');
      if (ticked('calc-he')) parts += p('safety.he') + Math.max(0, num('calc-he-users') - p('safety.he_users')) * p('safety.extra_part_user');
      if (ticked('calc-sec')) parts += p('safety.security') + guardExtra;
      var premiumWins = premium < parts;
      lines = [
        ['Premium, every part (' + Math.max(u, min) + ' × ' + peso(p('safety.premium_user')) + (guardExtra ? ' + extra guards' : '') + ')' + (premiumWins ? ', billed' : ''), premiumWins ? premium : 0, premium],
        ['Parts bought alone' + (premiumWins ? '' : ', billed'), premiumWins ? 0 : parts, parts],
        [plural(fw, 'field worker') + ' × ' + peso(p('safety.field_worker')), fw * p('safety.field_worker')],
        [plural(s, 'invited subcontractor') + ' × ' + peso(p('safety.subcontractor')), s * p('safety.subcontractor')]
      ];
    }
    renderCalc('calc-lines', 'calc-total', lines);
  }
  function renderCalc(listId, totalId, lines) {
    var list = doc.getElementById(listId);
    if (list) {
      while (list.firstChild) list.removeChild(list.firstChild);
      lines.forEach(function (l) {
        var li = el('li');
        li.appendChild(el('span', null, l[0]));
        li.appendChild(el('strong', null, peso(l.length > 2 ? l[2] : l[1])));
        list.appendChild(li);
      });
    }
    var total = lines.reduce(function (a, l) { return a + l[1]; }, 0);
    var out = doc.getElementById(totalId);
    if (out) out.textContent = peso(total);
  }
  // Maintenance (CMMS): a price per site with users included, plus a price per extra user at that site.
  function updateCalcEam() {
    var calc = doc.getElementById('calc-eam');
    if (!calc || !PRICES) return;
    var sites = num('calc-eam-sites'), u = num('calc-eam-users');
    var included = p('eam.users');
    var more = Math.max(0, u - included);
    renderCalc('calc-eam-lines', 'calc-eam-total', [
      [plural(sites, 'site') + ' × ' + peso(p('eam.site')) + ' (' + included + ' users included at each)', sites * p('eam.site')],
      [sites + ' × ' + plural(more, 'extra user') + ' × ' + peso(p('eam.extra_user')), sites * more * p('eam.extra_user')]
    ]);
  }
  // Construction: the first site, plus a price per extra site; Safety included up to construction.safety_users per site.
  var PIN_MAX = 12;
  var lastSites = 0;
  function updateCalcBuild() {
    var calc = doc.getElementById('calc-build');
    if (!calc || !PRICES) return;
    var n = Math.max(1, Math.min(num('calc-build-sites'), 200));
    var more = n - 1;
    renderCalc('calc-build-lines', 'calc-build-total', [
      ['First Construction site', p('construction.first_site')],
      [plural(more, 'extra site') + ' × ' + peso(p('construction.extra_site')), more * p('construction.extra_site')],
      ['Safety (HSSE) for up to ' + p('construction.safety_users') + ' users at each site (included)', 0]
    ]);
    var pins = doc.getElementById('calc-build-pins');
    if (pins) {
      while (pins.firstChild) pins.removeChild(pins.firstChild);
      var shown = Math.min(n, PIN_MAX);
      for (var i = 1; i <= shown; i++) {
        var li = el('li', null, i === 1 ? '1st' : String(i));
        if (i === 1) li.className = 'inc';
        if (i > lastSites) li.classList.add('new');
        pins.appendChild(li);
      }
      if (n > PIN_MAX) pins.appendChild(el('li', { 'class': 'more' }, '+' + (n - PIN_MAX)));
    }
    lastSites = n;
  }
  function initCalcBuild() {
    var calc = doc.getElementById('calc-build');
    if (!calc) return;
    calc.hidden = false;
    var input = doc.getElementById('calc-build-sites');
    calc.addEventListener('input', updateCalcBuild);
    calc.querySelectorAll('[data-step]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (!input) return;
        var v = Math.max(1, Math.min((parseInt(input.value, 10) || 1) + Number(b.getAttribute('data-step')), 200));
        input.value = String(v);
        updateCalcBuild();
      });
    });
    updateCalcBuild();
  }

  function initCalc() {
    if (!PRICES) PRICES = staticPrices();
    initCalcBuild();
    var calc = doc.getElementById('calc');
    if (calc) {
      calc.hidden = false;
      calc.addEventListener('input', updateCalc);
      calc.addEventListener('change', updateCalc);
      updateCalc();
    }
    var calcEam = doc.getElementById('calc-eam');
    if (calcEam) {
      calcEam.hidden = false;
      calcEam.addEventListener('input', updateCalcEam);
      updateCalcEam();
    }
  }

  /* ---------- Contact form -> mailto ---------- */
  /* contact.html?topic=eam|safety|construction|modules|pricing|server|support preselects the topic,
     and the demo buttons above the form set it with one tap. */
  var TOPICS = {
    eam: 'Maintenance (CMMS)',
    safety: 'Safety (HSSE) demo',
    construction: 'Construction',
    modules: 'Other modules',
    pricing: 'Pricing and payment',
    server: 'Running on our own server',
    support: 'Support'
  };
  function setTopic(form, value) {
    var sel = form.elements.topic;
    if (!sel) return false;
    for (var i = 0; i < sel.options.length; i++) {
      if (sel.options[i].text === value) { sel.selectedIndex = i; break; }
    }
    form.querySelectorAll('[data-topic]').forEach(function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-topic') === sel.value ? 'true' : 'false');
    });
    return true;
  }
  function initTopic(form) {
    var m = /[?&]topic=([a-z]+)/.exec(window.location.search);
    if (m && TOPICS[m[1]]) setTopic(form, TOPICS[m[1]]);
    var pick = form.querySelector('[data-demo-pick]');
    if (pick) {
      pick.hidden = false;
      pick.querySelectorAll('[data-topic]').forEach(function (b) {
        b.addEventListener('click', function () {
          setTopic(form, b.getAttribute('data-topic'));
          var msg = form.elements.message;
          if (msg) msg.focus();
        });
      });
    }
    var sel = form.elements.topic;
    if (sel) sel.addEventListener('change', function () { setTopic(form, sel.value); });
    if (sel) setTopic(form, sel.value);
  }

  /* ---------- Product tour tabs (WAI-ARIA tabs; without JS every panel shows) ---------- */
  function initTabs() {
    doc.querySelectorAll('[data-tabs]').forEach(function (box) {
      var tabs = Array.prototype.slice.call(box.querySelectorAll('[role="tab"]'));
      if (!tabs.length) return;
      function select(tab, focus) {
        tabs.forEach(function (t) {
          var on = t === tab;
          t.setAttribute('aria-selected', on ? 'true' : 'false');
          t.tabIndex = on ? 0 : -1;
          var p = doc.getElementById(t.getAttribute('aria-controls'));
          if (!p) return;
          if (on && p.hidden) {
            p.hidden = false;
            p.classList.remove('is-entering');
            void p.offsetWidth; // restart the entrance animation
            p.classList.add('is-entering');
          } else if (!on) {
            p.hidden = true;
          }
        });
        if (focus) tab.focus();
      }
      tabs.forEach(function (t, i) {
        t.addEventListener('click', function () { select(t, false); });
        t.addEventListener('keydown', function (e) {
          var k = e.key, j = null;
          if (k === 'ArrowRight' || k === 'ArrowDown') j = (i + 1) % tabs.length;
          else if (k === 'ArrowLeft' || k === 'ArrowUp') j = (i - 1 + tabs.length) % tabs.length;
          else if (k === 'Home') j = 0;
          else if (k === 'End') j = tabs.length - 1;
          if (j !== null) { e.preventDefault(); select(tabs[j], true); }
        });
      });
      select(tabs.filter(function (t) { return t.getAttribute('aria-selected') === 'true'; })[0] || tabs[0], false);
    });
  }

  function initContact() {
    var form = doc.getElementById('contact-form');
    if (!form) return;
    initTopic(form);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = function (n) { var f = form.elements[n]; return f ? String(f.value || '').trim() : ''; };
      var topic = v('topic') || 'General question';
      var body = [
        'Name: ' + v('name'),
        'Organisation: ' + v('org'),
        'Phone: ' + v('phone'),
        'Topic: ' + topic,
        '',
        v('message')
      ].join('\n');
      var href = 'mailto:customerservice@messerschmidts.online' +
        '?subject=' + encodeURIComponent('[Website] ' + topic + (v('org') ? ' - ' + v('org') : '')) +
        '&body=' + encodeURIComponent(body);
      window.location.href = href;
      var note = doc.getElementById('contact-note');
      if (note) note.textContent = 'Your e-mail app should open with the message ready to send. If nothing happens, write to customerservice@messerschmidts.online.';
    });
  }

  /* ---------- Misc ---------- */
  function initYear() {
    doc.querySelectorAll('[data-year]').forEach(function (n) { n.textContent = String(new Date().getFullYear()); });
  }
  function initPrint() {
    window.addEventListener('beforeprint', function () {
      doc.querySelectorAll('details:not([open])').forEach(function (d) { d.setAttribute('open', ''); d.setAttribute('data-print-open', ''); });
    });
    window.addEventListener('afterprint', function () {
      doc.querySelectorAll('details[data-print-open]').forEach(function (d) { d.removeAttribute('open'); d.removeAttribute('data-print-open'); });
    });
  }

  /* ---------- Motion helpers ---------- */
  var reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var hasIO = 'IntersectionObserver' in window;

  /* ---------- Process graphs ----------
     Lights the nodes of each [data-flow] one by one when it scrolls into view.
     The <ol> text is always present; with reduced motion (or no observer)
     every node is lit at once. */
  function initFlows() {
    var flows = doc.querySelectorAll('[data-flow]');
    if (!flows.length) return;
    var STEP_MS = 420;
    flows.forEach(function (flow) {
      var steps = flow.querySelectorAll('.flow-step');
      var timers = [];
      function lightAll() {
        steps.forEach(function (s) { s.classList.add('is-on'); });
        flow.classList.add('is-done');
      }
      function play() {
        timers.forEach(clearTimeout);
        timers = [];
        flow.classList.remove('is-done');
        steps.forEach(function (s) { s.classList.remove('is-on'); });
        steps.forEach(function (s, i) {
          timers.push(setTimeout(function () { s.classList.add('is-on'); }, 120 + i * STEP_MS));
        });
        timers.push(setTimeout(function () { flow.classList.add('is-done'); }, 120 + steps.length * STEP_MS));
      }
      if (reduceMotion || !hasIO) { lightAll(); return; }
      var replay = flow.querySelector('.flow-replay');
      if (replay) {
        replay.hidden = false;
        replay.addEventListener('click', play);
      }
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) { io.disconnect(); play(); }
        });
      }, { threshold: 0.35 });
      io.observe(flow);
    });
  }

  /* ---------- Reveal on scroll ----------
     Only for blocks that start below the first screen, so nothing visible
     at load ever flickers. Opacity/transform only: no layout shift. */
  function initReveal() {
    // Deep links (#section) jump straight to content: never hide it there.
    if (reduceMotion || !hasIO || window.location.hash) return;
    var sel = '.section .section-head, .section .grid > *, .offers > *, .plans > *, .flow, .split > *, .cta-band, .table-wrap, .faq-group, .section .panel';
    var vh = window.innerHeight || doc.documentElement.clientHeight;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    var nodes = Array.prototype.slice.call(doc.querySelectorAll(sel));
    var tops = nodes.map(function (n) { return n.getBoundingClientRect().top; });
    nodes.forEach(function (n, i) {
      if (tops[i] < vh) return;
      if (n.closest('.hero, .page-hero')) return;
      if (n.parentElement && n.parentElement.closest('.rv')) return; // parent already reveals
      var idx = Array.prototype.indexOf.call(n.parentElement.children, n);
      n.style.setProperty('--rv-d', Math.min(idx, 5) * 70 + 'ms');
      n.classList.add('rv');
      io.observe(n);
    });
    // Make sure printing never hides anything.
    window.addEventListener('beforeprint', function () {
      doc.querySelectorAll('.rv').forEach(function (n) { n.classList.add('in'); });
    });
  }

  /* ---------- Header dropdowns (disclosure pattern) ----------
     Each .menu-toggle button shows/hides the panel it controls. Escape closes the
     open panel and returns focus to its button; a click outside or focus leaving
     the item closes it too. Without JS, CSS opens panels on hover/focus. */
  function initMenus() {
    var items = doc.querySelectorAll('.has-menu');
    if (!items.length) return;
    function setOpen(li, open) {
      var b = li.querySelector('.menu-toggle');
      li.classList.toggle('is-open', open);
      if (b) b.setAttribute('aria-expanded', open ? 'true' : 'false');
    }
    function closeAll(except) {
      items.forEach(function (li) { if (li !== except) setOpen(li, false); });
    }
    items.forEach(function (li) {
      var b = li.querySelector('.menu-toggle');
      if (!b) return;
      b.addEventListener('click', function () {
        var open = !li.classList.contains('is-open');
        closeAll(li);
        setOpen(li, open);
      });
      li.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && li.classList.contains('is-open')) {
          e.stopPropagation();
          setOpen(li, false);
          b.focus();
        }
      });
      li.addEventListener('focusout', function (e) {
        if (e.relatedTarget && !li.contains(e.relatedTarget)) setOpen(li, false);
      });
    });
    doc.addEventListener('click', function (e) {
      if (!e.target.closest || !e.target.closest('.has-menu')) closeAll(null);
    });
  }

  /* ---------- Counters ----------
     [data-count] figures count up from zero once when they scroll into view.
     The final text is in the HTML, so without JS or with reduced motion it simply shows. */
  /* [data-count-loop]: the A-16 safe-days figure rolls up from zero in step with its ring
     (5 s up, 3 s hold, repeat) while on screen. Static under reduced motion. */
  /* Footer "Pause animations": stops every looping animation (CSS and SVG) on all pages; remembered in this browser. */
  function initMotionToggle() {
    var btn = doc.querySelector('.motion-toggle');
    if (!btn || reduceMotion) return;
    btn.hidden = false;
    function apply(off) {
      doc.documentElement.classList.toggle('motion-off', off);
      btn.setAttribute('aria-pressed', off ? 'true' : 'false');
      btn.textContent = off ? 'Play animations' : 'Pause animations';
      doc.querySelectorAll('svg').forEach(function (s) { if (off && s.pauseAnimations) s.pauseAnimations(); else if (!off && s.unpauseAnimations) s.unpauseAnimations(); });
    }
    var off = false;
    try { off = window.localStorage.getItem('ms-motion') === 'off'; } catch (e) {}
    apply(off);
    btn.addEventListener('click', function () {
      off = !off; apply(off);
      try { window.localStorage.setItem('ms-motion', off ? 'off' : 'on'); } catch (e) {}
    });
  }

  function initLoopCounters() {
    var nodes = doc.querySelectorAll('[data-count-loop]');
    if (!nodes.length || reduceMotion || !window.requestAnimationFrame) return;
    nodes.forEach(function (n) {
      var target = parseInt(n.textContent, 10);
      if (!isFinite(target)) return;
      var t0 = null, visible = true;
      if (hasIO) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; }).observe(n);
      function step(ts) {
        if (t0 === null) t0 = ts;
        var k = ((ts - t0) % 8000) / 5000;
        if (visible) n.textContent = String(Math.round(target * (k >= 1 ? 1 : 1 - Math.pow(1 - k, 3))));
        window.requestAnimationFrame(step);
      }
      window.requestAnimationFrame(step);
    });
  }

  function initCounters() {
    var nodes = doc.querySelectorAll('[data-count]');
    if (!nodes.length || reduceMotion || !hasIO || !window.requestAnimationFrame) return;
    nodes.forEach(function (n) {
      var text = n.textContent;
      var m = text.match(/^(\D*)([\d.,]+)(.*)$/);
      if (!m) return;
      var target = parseFloat(m[2].replace(/,/g, ''));
      if (!isFinite(target)) return;
      var dec = (m[2].split('.')[1] || '').length;
      var fmt = function (v) {
        return m[1] + v.toLocaleString('en-PH', { minimumFractionDigits: dec, maximumFractionDigits: dec }) + m[3];
      };
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (!e.isIntersecting) return;
          io.disconnect();
          var t0 = null, dur = 1200;
          function step(ts) {
            if (t0 === null) t0 = ts;
            var k = Math.min(1, (ts - t0) / dur);
            var eased = 1 - Math.pow(1 - k, 3);
            n.textContent = fmt(target * eased);
            if (k < 1) window.requestAnimationFrame(step); else n.textContent = text;
          }
          n.textContent = fmt(0);
          window.requestAnimationFrame(step);
        });
      }, { threshold: 0.4 });
      io.observe(n);
    });
  }

  /* Marks [data-inview] blocks once visible, so their CSS
     animations start when seen rather than off-screen. */
  function initInView() {
    var nodes = doc.querySelectorAll('[data-inview]');
    if (!nodes.length) return;
    if (reduceMotion || !hasIO) { nodes.forEach(function (n) { n.classList.add('in-view'); }); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in-view'); io.unobserve(e.target); }
      });
    }, { threshold: 0.25 });
    nodes.forEach(function (n) { io.observe(n); });
  }

  /* ---------- FAQ finder ----------
     [data-faq-tools] (hidden without JS) filters the questions as you type and
     opens or closes every answer. The count is announced politely. */
  function initFaqTools() {
    var tools = doc.querySelector('[data-faq-tools]');
    if (!tools) return;
    var input = tools.querySelector('input');
    var count = tools.querySelector('.faq-count');
    var empty = doc.querySelector('.faq-empty');
    var items = Array.prototype.slice.call(doc.querySelectorAll('.faq details'));
    var groups = Array.prototype.slice.call(doc.querySelectorAll('.faq-group'));
    tools.hidden = false;
    function filter() {
      var q = (input.value || '').trim().toLowerCase();
      var shown = 0;
      items.forEach(function (d) {
        var hit = !q || d.textContent.toLowerCase().indexOf(q) !== -1;
        d.hidden = !hit;
        if (hit) shown++;
        if (q && hit && !d.open) { d.open = true; d.setAttribute('data-auto-open', ''); }
        if (!q && d.hasAttribute('data-auto-open')) { d.open = false; d.removeAttribute('data-auto-open'); }
      });
      groups.forEach(function (g) { g.hidden = !g.querySelector('details:not([hidden])'); });
      if (empty) empty.hidden = shown > 0;
      if (count) count.textContent = q ? (shown + ' of ' + items.length + ' questions match') : '';
    }
    input.addEventListener('input', filter);
    if (window.location.hash === '#faq-find') { try { input.focus(); } catch (e) {} }
    tools.querySelectorAll('[data-faq-all]').forEach(function (b) {
      b.addEventListener('click', function () {
        var open = b.getAttribute('data-faq-all') === 'open';
        items.forEach(function (d) { if (!d.hidden) d.open = open; d.removeAttribute('data-auto-open'); });
      });
    });
  }

  /* ---------- App previews: slideshows from assets/screens/previews.json ----------
     The manifest lists each app's slides (file, title, alt, size, capture date).
     tools/capture-previews.mjs rewrites the images and the manifest after an app
     release; no HTML edit is needed. Without JS (or if the manifest cannot be read)
     the first slide written in the HTML stays as a plain picture.
     Pattern: WAI-ARIA APG auto-rotating carousel. It advances every 5 s, pauses
     on hover and while focus is inside, has a pause/play button, previous/next,
     one button per slide and swipe; it never rotates with reduced motion. */
  var SCRIPT_SRC = (doc.currentScript && doc.currentScript.src) || '';
  var SLIDE_MS = 5000;
  function screenUrl(name) {
    try { return new URL('screens/' + name, SCRIPT_SRC || window.location.href).href; } catch (e) { return 'assets/screens/' + name; }
  }
  function safeName(s) { return typeof s === 'string' && /^[a-z0-9-]+$/.test(s) ? s : null; }
  var ICON = {
    prev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m15 5-7 7 7 7"/></svg>',
    next: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m9 5 7 7-7 7"/></svg>',
    pause: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>',
    play: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M7 4.5v15l12-7.5z"/></svg>'
  };

  function buildSlide(s, i, n, sizes) {
    var slide = el('div', { 'class': 'car-slide', role: 'group', 'aria-roledescription': 'slide', 'aria-label': (i + 1) + ' of ' + n + ': ' + s.title });
    var fig = el('figure', { 'class': 'mock shot-frame' });
    var bar = el('div', { 'class': 'mock-bar', 'aria-hidden': 'true' });
    bar.appendChild(el('i')); bar.appendChild(el('i')); bar.appendChild(el('i'));
    bar.appendChild(el('b', null, s.title));
    bar.appendChild(el('span', { 'class': 'pill ok live' }, 'Online'));
    fig.appendChild(bar);
    var pic = el('picture', { 'class': 'shot' });
    var src = el('source', { type: 'image/webp', sizes: sizes });
    var img = el('img', { loading: 'lazy', width: String(s.width || 1280), height: String(s.height || 800), sizes: sizes, decoding: 'async', alt: s.alt || '' });
    // Lazy: only the first slide gets its address now; the rest load when needed.
    src.setAttribute('data-srcset', screenUrl(s.file + '-640.webp') + ' 640w, ' + screenUrl(s.file + '-1280.webp') + ' 1280w');
    img.setAttribute('data-srcset', screenUrl(s.file + '-640.jpg') + ' 640w, ' + screenUrl(s.file + '-1280.jpg') + ' 1280w');
    img.setAttribute('data-src', screenUrl(s.file + '-640.jpg'));
    pic.appendChild(src); pic.appendChild(img);
    fig.appendChild(pic);
    slide.appendChild(fig);
    return slide;
  }
  function loadSlide(slide) {
    if (!slide || slide.getAttribute('data-loaded')) return;
    slide.setAttribute('data-loaded', '1');
    slide.querySelectorAll('[data-srcset]').forEach(function (n) { n.setAttribute('srcset', n.getAttribute('data-srcset')); n.removeAttribute('data-srcset'); });
    slide.querySelectorAll('img[data-src]').forEach(function (n) { n.setAttribute('src', n.getAttribute('data-src')); n.removeAttribute('data-src'); });
  }

  function initCarousel(root, app, manifest) {
    var slides = (app.slides || []).filter(function (s) { return s && safeName(s.file) && typeof s.title === 'string'; });
    if (!slides.length) return;
    var viewport = root.querySelector('.car-viewport');
    if (!viewport) return;
    var sizes = root.getAttribute('data-sizes') || '(min-width: 1100px) 720px, 94vw';
    var id = viewport.id || ('car-' + Math.random().toString(36).slice(2, 8));
    viewport.id = id;
    while (viewport.firstChild) viewport.removeChild(viewport.firstChild);
    var nodes = slides.map(function (s, i) { var n = buildSlide(s, i, slides.length, sizes); viewport.appendChild(n); return n; });
    loadSlide(nodes[0]);
    root.classList.add('is-ready');
    if (nodes.length < 2) { nodes[0].classList.add('is-active'); return; }

    var controls = el('div', { 'class': 'car-controls' });
    var play = el('button', { type: 'button', 'class': 'car-btn car-play' });
    var prev = el('button', { type: 'button', 'class': 'car-btn car-prev', 'aria-controls': id, 'aria-label': 'Previous screen' });
    var next = el('button', { type: 'button', 'class': 'car-btn car-next', 'aria-controls': id, 'aria-label': 'Next screen' });
    prev.innerHTML = ICON.prev; next.innerHTML = ICON.next;
    var dots = el('div', { 'class': 'car-dots', role: 'group', 'aria-label': 'Choose a screen' });
    var dotBtns = slides.map(function (s, i) {
      var b = el('button', { type: 'button', 'class': 'car-dot', 'aria-controls': id, 'aria-label': s.title });
      b.appendChild(el('span', { 'aria-hidden': 'true' }));
      b.addEventListener('click', function () { show(i, true); });
      dots.appendChild(b);
      return b;
    });
    controls.appendChild(play); controls.appendChild(prev); controls.appendChild(dots); controls.appendChild(next);
    root.appendChild(controls);

    var cur = 0, timer = null, userStopped = reduceMotion, hover = false, focusIn = false, seen = !hasIO;
    function show(i, byUser) {
      cur = (i + nodes.length) % nodes.length;
      loadSlide(nodes[cur]);
      nodes.forEach(function (n, j) {
        var on = j === cur;
        n.classList.toggle('is-active', on);
        if (on) { n.removeAttribute('aria-hidden'); n.inert = false; } else { n.setAttribute('aria-hidden', 'true'); n.inert = true; }
        if (on) dotBtns[j].setAttribute('aria-current', 'true'); else dotBtns[j].removeAttribute('aria-current');
      });
      loadSlide(nodes[(cur + 1) % nodes.length]); // the next one is ready before it is shown
      if (byUser) restart();
    }
    function running() { return !userStopped && !hover && !focusIn && seen && !doc.hidden && root.offsetParent !== null; }
    function tick() { if (running()) show(cur + 1, false); }
    function restart() { clearInterval(timer); timer = null; if (!userStopped) timer = setInterval(tick, SLIDE_MS); }
    function setPlay() {
      play.innerHTML = userStopped ? ICON.play : ICON.pause;
      play.setAttribute('aria-label', userStopped ? 'Start the slide show' : 'Stop the slide show');
      viewport.setAttribute('aria-live', userStopped ? 'polite' : 'off');
      root.classList.toggle('is-stopped', userStopped);
    }
    play.addEventListener('click', function () { userStopped = !userStopped; setPlay(); restart(); });
    prev.addEventListener('click', function () { show(cur - 1, true); });
    next.addEventListener('click', function () { show(cur + 1, true); });
    root.addEventListener('mouseenter', function () { hover = true; });
    root.addEventListener('mouseleave', function () { hover = false; });
    root.addEventListener('focusin', function () { focusIn = true; });
    root.addEventListener('focusout', function (e) { if (!e.relatedTarget || !root.contains(e.relatedTarget)) focusIn = false; });
    // Swipe on touch screens; vertical scrolling stays with the page.
    var sx = null, sy = null;
    viewport.addEventListener('pointerdown', function (e) { if (e.pointerType === 'mouse') return; sx = e.clientX; sy = e.clientY; });
    viewport.addEventListener('pointerup', function (e) {
      if (sx === null) return;
      var dx = e.clientX - sx, dy = e.clientY - sy; sx = sy = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.3) show(cur + (dx < 0 ? 1 : -1), true);
    });
    viewport.addEventListener('pointercancel', function () { sx = sy = null; });
    if (hasIO) {
      new IntersectionObserver(function (es) {
        es.forEach(function (e) { seen = e.isIntersecting; if (seen) loadSlide(nodes[(cur + 1) % nodes.length]); });
      }, { rootMargin: '200px 0px' }).observe(root);
    }
    setPlay();
    show(0, false);
    restart();
  }

  function initPreviews() {
    var boxes = doc.querySelectorAll('[data-carousel]');
    var singles = doc.querySelectorAll('[data-preview]');
    if ((!boxes.length && !singles.length) || !window.fetch) return;
    fetch(screenUrl('previews.json'), { cache: 'no-cache', credentials: 'omit' })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (m) {
        if (!m || typeof m !== 'object' || !m.apps || typeof m.apps !== 'object') return;
        boxes.forEach(function (box) {
          var app = m.apps[box.getAttribute('data-carousel')];
          if (app && Array.isArray(app.slides)) initCarousel(box, app, m);
        });
        // A single picture tied to one slide keeps its alt text in step.
        singles.forEach(function (fig) {
          var ref = (fig.getAttribute('data-preview') || '').split('/');
          var app = m.apps[ref[0]];
          var s = app && Array.isArray(app.slides) ? app.slides.filter(function (x) { return x && x.file === ref[1]; })[0] : null;
          if (!s) return;
          var img = fig.querySelector('img');
          if (img && typeof s.alt === 'string') img.setAttribute('alt', s.alt);
        });
      })
      .catch(function () { /* keep the static first slide */ });
  }

  function init() {
    initTrials();
    initFaqTools();
    initPreviews();
    initTabs();
    initMenus();
    initCounters();
    initLoopCounters();
    initMotionToggle();
    if (reduceMotion) doc.querySelectorAll('svg.a16-net').forEach(function (s) { if (s.pauseAnimations) s.pauseAnimations(); });
    initInView();
    initNav();
    initAppLinks();
    initYear();
    initPrices();
    initCalc();
    initContact();
    initPrint();
    initFlows();
    initReveal();
    initPayMethods();
  }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init);
  else init();
})();
