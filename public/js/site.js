(() => {
  const d = document, L = location;
  // First touch for this tab: where the visitor came from, sent along with any form.
  let first = {};
  try {
    first = JSON.parse(sessionStorage.getItem('bsg') || 'null') || {};
    if (!first.landing) {
      const q = new URLSearchParams(L.search);
      first = { landing: L.pathname, ref: d.referrer, us: q.get('utm_source') || '', um: q.get('utm_medium') || '' };
      sessionStorage.setItem('bsg', JSON.stringify(first));
    }
  } catch { /* storage blocked */ }
  // Plain-file version of the site: analytics go to Google (only with consent) and forms to a Google Sheet.
  const cfg = d.body.dataset, isStatic = 'static' in cfg;
  const gtag = function () { (window.dataLayer = window.dataLayer || []).push(arguments); };
  let gaOn = false;
  const startGa = () => {
    if (gaOn || !cfg.ga) return;
    gaOn = true;
    gtag('js', new Date()); gtag('config', cfg.ga);
    const s = d.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(cfg.ga); d.head.append(s);
  };
  const send = (o) => {
    if (isStatic) { if (gaOn && o.t === 'click') gtag('event', 'site_click', { label: o.l, link_url: o.h || '' }); return; }
    const b = JSON.stringify({ p: L.pathname, ...o });
    if (!(navigator.sendBeacon && navigator.sendBeacon('/api/e', b))) fetch('/api/e', { method: 'POST', body: b, keepalive: true }).catch(() => {});
  };
  const box = d.getElementById('consent');
  if (box) {
    let choice = null;
    try { choice = localStorage.getItem('bsg-consent'); } catch { /* storage blocked */ }
    if (choice === 'yes') startGa(); else if (choice !== 'no') box.hidden = false;
    box.addEventListener('click', (e) => {
      const c = e.target.dataset.choice;
      if (!c) return;
      try { localStorage.setItem('bsg-consent', c); } catch { /* storage blocked */ }
      box.hidden = true;
      if (c === 'yes') return startGa();
      if (!gaOn) return;
      d.cookie.split('; ').map((x) => x.split('=')[0]).filter((n) => n.startsWith('_ga')).forEach((n) => ['', '; domain=.' + L.hostname.replace(/^www\./, '')].forEach((h) => { d.cookie = n + '=; Max-Age=0; path=/' + h; }));
      L.reload();
    });
    d.querySelector('[data-consent]').addEventListener('click', () => { box.hidden = false; });
  }
  const q = new URLSearchParams(L.search);
  let internal = false;
  try { internal = new URL(d.referrer).host === L.host; } catch { /* no referrer */ }
  send({ t: 'view', r: d.referrer, i: internal ? 1 : 0, w: innerWidth, us: q.get('utm_source') || '', um: q.get('utm_medium') || '', uc: q.get('utm_campaign') || '' });

  d.addEventListener('click', (e) => {
    const el = e.target.closest('[data-track],a[href]');
    if (!el) return;
    const href = el.getAttribute('href') || '';
    let label = el.dataset.track;
    if (!label) {
      if (/wa\.me/.test(href)) label = 'WhatsApp';
      else if (href.startsWith('tel:')) label = 'Phone number';
      else if (href.startsWith('mailto:')) label = 'Email address';
      else if (/^https?:/.test(href) && new URL(href).host !== L.host) label = 'Outbound: ' + new URL(href).host.replace(/^www\./, '');
      else label = 'Link: ' + (el.textContent.trim().replace(/\s+/g, ' ') || el.getAttribute('aria-label') || href).slice(0, 60);
    }
    send({ t: 'click', l: label, h: href });
  });

  const form = d.querySelector('.lead-form');
  if (form) {
    const set = (n, v) => { const i = form.elements[n]; if (i && !i.value) i.value = v || ''; };
    set('_landing', first.landing); set('_ref', first.ref); set('_channel', first.us ? first.us + '|' + first.um : '');
    let started = false;
    form.addEventListener('input', () => { if (!started) { started = true; send({ t: 'click', l: 'Form started: ' + form.dataset.form }); } });
    if (isStatic) {
      const want = q.get('service'), sel = form.elements.service;
      if (want && sel) sel.value = [...sel.options].some((o) => o.value === want) ? want : '';
      const btn = form.querySelector('[type=submit]'), text = btn.textContent, err = d.getElementById('form-error');
      const waLink = (data) => {
        const lines = ['Hi Brand Set Go! (' + form.dataset.form + ')'];
        for (const [k, v] of data) if (v && !k.startsWith('_') && k !== 'website') lines.push(form.elements[k].labels[0].firstChild.textContent.trim() + ': ' + v);
        return 'https://wa.me/' + cfg.wa + '?text=' + encodeURIComponent(lines.join('\n').slice(0, 1800));
      };
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const data = new FormData(form);
        if (!cfg.sheet) { L.href = waLink(data); return; }
        btn.disabled = true; btn.textContent = 'Sending…'; err.hidden = true;
        try {
          const r = await fetch(cfg.sheet, { method: 'POST', body: new URLSearchParams(data), signal: AbortSignal.timeout(25000) });
          const out = await r.json();
          if (!out.ok) throw new Error('refused');
          if (gaOn) gtag('event', 'generate_lead', { form: form.dataset.form });
          setTimeout(() => { L.href = '/thank-you/' + form.elements._form.value; }, gaOn ? 300 : 0);
        } catch {
          const a = d.createElement('a'); a.href = waLink(data); a.textContent = 'Send it on WhatsApp instead';
          err.replaceChildren('We could not confirm that your message was sent. ', a, '. Your answers are still here.');
          err.hidden = false; err.scrollIntoView({ block: 'center' });
          btn.disabled = false; btn.textContent = text;
        }
      });
    } else form.addEventListener('submit', () => { const b = form.querySelector('[type=submit]'); setTimeout(() => { b.disabled = true; b.textContent = 'Sending…'; }); });
    addEventListener('pageshow', (e) => { if (e.persisted) L.reload(); });
    const bad = form.querySelector('[aria-invalid]');
    if (bad) bad.focus();
  }

  const burger = d.querySelector('.burger'), menu = d.getElementById('menu');
  const toggle = (o) => { burger.setAttribute('aria-expanded', o); menu.classList.toggle('open', o); burger.textContent = o ? 'Close' : 'Menu'; };
  burger.addEventListener('click', () => toggle(burger.getAttribute('aria-expanded') !== 'true'));

  const buddy = d.getElementById('buddy'), bb = buddy.querySelector('button'), bubble = d.getElementById('bubble');
  const chat = (o) => { bubble.hidden = !o; bb.setAttribute('aria-expanded', o); };
  bb.addEventListener('click', () => chat(bubble.hidden));
  d.addEventListener('click', (e) => { if (!buddy.contains(e.target)) chat(false); });
  d.addEventListener('keydown', (e) => { if (e.key === 'Escape') { chat(false); toggle(false); } });

  // The process line fills and its steps light up as they reach the middle of the screen.
  const line = d.querySelector('.line');
  if (line) {
    line.classList.add('js');
    let wait = false;
    const light = () => {
      wait = false;
      const r = line.getBoundingClientRect(), mid = innerHeight * 0.62;
      line.style.setProperty('--fill', Math.max(0, Math.min(1, (mid - r.top) / r.height)).toFixed(3));
      for (const li of line.children) li.classList.toggle('lit', li.getBoundingClientRect().top < mid);
    };
    addEventListener('scroll', () => { if (!wait) { wait = true; requestAnimationFrame(light); } }, { passive: true });
    addEventListener('resize', light); light();
  }

  const cat = d.querySelector('.cat');
  if (cat) {
    cat.addEventListener('click', () => { cat.classList.remove('hop'); void cat.offsetWidth; cat.classList.add('hop'); });
    if (matchMedia('(hover:hover) and (prefers-reduced-motion:no-preference)').matches) addEventListener('pointermove', (e) => cat.style.setProperty('--lean', ((e.clientX / innerWidth - 0.5) * 7).toFixed(1) + 'deg'), { passive: true });
    // The floating helper stays out of the way while the big mascot is on screen.
    new IntersectionObserver(([e]) => buddy.classList.toggle('away', e.isIntersecting)).observe(cat);
  }
  // Links from the previous single-page site.
  const old = { '#/services': '/services', '#/portfolio': '/work', '#/why': '/about', '#/clients': '/work', '#/careers': '/careers', '#/contact': '/contact' }[L.hash];
  if (old && L.pathname === '/') L.replace(old);
})();
