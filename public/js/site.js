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
  const send = (o) => {
    const b = JSON.stringify({ p: L.pathname, ...o });
    if (!(navigator.sendBeacon && navigator.sendBeacon('/api/e', b))) fetch('/api/e', { method: 'POST', body: b, keepalive: true }).catch(() => {});
  };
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
    form.addEventListener('submit', () => { const b = form.querySelector('[type=submit]'); setTimeout(() => { b.disabled = true; b.textContent = 'Sending…'; }); });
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
