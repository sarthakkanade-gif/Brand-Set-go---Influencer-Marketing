import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { SITE_URL, PORT, DATA_DIR, TRUST_PROXY, PROD } from './src/config.js';
import { run, prune } from './src/db.js';
import { dayOf, limiter, safeEqual, sha } from './src/util.js';
import { PUBLIC } from './src/layout.js';
import { forms } from './src/content.js';
import * as site from './src/pages.js';
import * as admin from './src/admin.js';
import * as auth from './src/auth.js';
import { track, logBot, isBot, classify } from './src/analytics.js';

const MIME = { '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };
const HTML = 'text/html; charset=utf-8';
const canonical = new URL(SITE_URL);
const httpsSite = canonical.protocol === 'https:';
const SECURITY = {
  'Content-Security-Policy': `default-src 'self'; img-src 'self' https: data:; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self'; font-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'; object-src 'none'`,
  'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin', 'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  ...(PROD && httpsSite && { 'Strict-Transport-Security': 'max-age=31536000' })
};
const formOk = limiter(8, 60 * 60e3), eventOk = limiter(240, 60e3);

const ipOf = (req) => {
  // Behind a proxy, only the last entry was added by it. Earlier ones can be forged by the visitor.
  const f = TRUST_PROXY && String(req.headers['x-forwarded-for'] || '').split(',').pop().trim();
  return f || req.socket.remoteAddress || '';
};
const cookie = (req) => /(?:^|;\s*)bsg_admin=([^;]+)/.exec(req.headers.cookie || '')?.[1];
const setCookie = (v, age) => `bsg_admin=${v}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${age}${PROD && httpsSite ? '; Secure' : ''}`;

function send(req, res, status, body, headers = {}) {
  let buf = Buffer.isBuffer(body) ? body : Buffer.from(body || '');
  const h = { ...SECURITY, 'Content-Type': HTML, ...headers };
  if (status === 200 && !h['Cache-Control']?.includes('no-store')) {
    h.ETag = `W/"${sha(buf).slice(0, 20)}"`;
    if (req.headers['if-none-match'] === h.ETag) { res.writeHead(304, h); return res.end(); }
  }
  if (/text|javascript|json|xml/.test(h['Content-Type']) && buf.length > 800) {
    const ae = req.headers['accept-encoding'] || '';
    h.Vary = 'Accept-Encoding';
    if (/\bbr\b/.test(ae)) { buf = zlib.brotliCompressSync(buf, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 5 } }); h['Content-Encoding'] = 'br'; }
    else if (/gzip/.test(ae)) { buf = zlib.gzipSync(buf); h['Content-Encoding'] = 'gzip'; }
  }
  h['Content-Length'] = buf.length;
  res.writeHead(status, h);
  res.end(req.method === 'HEAD' ? undefined : buf);
}
const redirect = (res, to, status = 303, headers = {}) => { res.writeHead(status, { ...SECURITY, Location: to, ...headers }); res.end(); };

function body(req, max) {
  return new Promise((ok, no) => {
    const parts = []; let n = 0;
    req.on('data', (c) => { n += c.length; if (n > max) { no(Object.assign(new Error('Too large'), { status: 413 })); req.resume(); } else parts.push(c); });
    req.on('end', () => ok(Buffer.concat(parts)));
    req.on('error', no);
  });
}

function staticFile(req, res, root, rel, versioned) {
  const file = path.join(root, path.normalize('/' + rel));
  const type = MIME[path.extname(file)];
  if (!type || !file.startsWith(root + path.sep)) return false;
  let buf;
  try { buf = fs.readFileSync(file); } catch { return false; }
  send(req, res, 200, buf, { 'Content-Type': type, 'Cache-Control': versioned ? 'public, max-age=31536000, immutable' : 'public, max-age=604800' });
  return true;
}

async function submitForm(req, res, kind) {
  const b = new URLSearchParams((await body(req, 64e3)).toString());
  const f = forms[kind], v = {}, e = {};
  if (b.get('website')) return redirect(res, `/thank-you?for=${kind}`); // filled honeypot
  for (const x of f.fields) {
    const t = String(b.get(x.name) || '').replace(/\r\n/g, '\n').trim();
    v[x.name] = t.slice(0, x.max);
    if (x.required && !t) e[x.name] = x.options ? 'Please choose one.' : 'Please fill this in.';
    else if (t.length > x.max) e[x.name] = `Please keep this under ${x.max} characters.`;
    else if (x.type === 'email' && t && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t)) e[x.name] = 'This email address looks incomplete.';
    else if (x.type === 'tel' && t && (/[^\d\s()+.-]/.test(t) || !/^\d{8,15}$/.test(t.replace(/\D/g, '')))) e[x.name] = 'Please enter a valid phone number.';
    else if (x.options && t && !x.options.includes(t)) e[x.name] = 'Please choose one from the list.';
  }
  const meta = Object.fromEntries(['_channel', '_ref', '_landing'].map((k) => [k, String(b.get(k) || '').slice(0, 500)]));
  if (!Object.keys(e).length && !formOk(ipOf(req))) e._ = 'Too many messages from this connection. Please try later, or email us.';
  if (Object.keys(e).length) return send(req, res, e._ ? 429 : 422, site.formPages[kind]({ ...v, ...meta }, e), { 'Cache-Control': 'no-store' });
  const [us, um] = meta._channel.split('|');
  const c = classify(meta._ref, us, um), now = Date.now();
  run('INSERT INTO leads(ts,day,type,name,email,phone,data,channel,referrer,landing) VALUES(?,?,?,?,?,?,?,?,?,?)', now, dayOf(now), kind, v.name, v.email, v.phone, JSON.stringify(v), c.channel === 'Internal' ? 'Direct' : c.channel, c.source, meta._landing.slice(0, 200));
  redirect(res, `/thank-you?for=${kind}`);
}

async function adminRoute(req, res, p, q) {
  const noStore = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' };
  const html = (h, s = 200) => send(req, res, s, h, noStore);
  const s = auth.session(cookie(req));
  if (p === '/admin/login') {
    if (req.method !== 'POST') return s ? redirect(res, '/admin') : html(admin.loginPage());
    const b = new URLSearchParams((await body(req, 8e3)).toString());
    if (!auth.loginAllowed(ipOf(req))) return html(admin.loginPage('Too many attempts. Wait 15 minutes and try again.'), 429);
    const r = await auth.login(b.get('email'), b.get('password'));
    return r ? redirect(res, '/admin', 303, { 'Set-Cookie': setCookie(r.token, r.maxAge) }) : html(admin.loginPage('That email and password do not match.'), 401);
  }
  if (!s) return redirect(res, '/admin/login');
  if (req.method === 'GET' || req.method === 'HEAD') {
    if (p === '/admin/leads.csv') return send(req, res, 200, admin.leadsCsv(q), { ...noStore, 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="brand-set-go-responses-${dayOf(Date.now())}.csv"` });
    const out = admin.adminGet(p, q, s);
    return out ? html(out) : html(site.notFound(), 404);
  }
  if (p === '/admin/upload') {
    if (!safeEqual(req.headers['x-csrf'] || '', s.csrf)) return send(req, res, 403, 'Session expired. Reload the page.', noStore);
    const buf = await body(req, 5 * 1024 * 1024), name = admin.imageName(buf);
    if (!name) return send(req, res, 415, 'Use a JPG, PNG or WebP picture.', noStore);
    fs.writeFileSync(path.join(DATA_DIR, 'uploads', name), buf);
    return send(req, res, 200, `/uploads/${name}`, { ...noStore, 'Content-Type': 'text/plain' });
  }
  const b = new URLSearchParams((await body(req, 1e6)).toString());
  if (!safeEqual(b.get('_csrf') || '', s.csrf)) return html('Session expired. Go back, reload the page and try again.', 403);
  if (p === '/admin/logout') { auth.logout(s.sid); return redirect(res, '/admin/login', 303, { 'Set-Cookie': setCookie('', 0) }); }
  if (p === '/admin/password') {
    if (!auth.loginAllowed(ipOf(req))) return html(admin.settingsPage(s, '', 'Too many attempts. Wait 15 minutes and try again.'), 429);
    if (!(await auth.checkPassword(String(b.get('current') || '').slice(0, 200), s.pass))) return html(admin.settingsPage(s, '', 'Your current password is not correct.'), 422);
    const next = String(b.get('next') || '');
    if (next.length < 10 || next.length > 200) return html(admin.settingsPage(s, '', 'The new password needs at least 10 characters.'), 422);
    await auth.setPassword(s.id, next, s.sid);
    return redirect(res, '/admin/settings?msg=password');
  }
  const out = admin.adminPost(p, b, s);
  if (!out) return html(site.notFound(), 404);
  return out.redirect ? redirect(res, out.redirect) : html(out, 422);
}

const pages = {
  '/': site.home, '/services': site.servicesPage, '/work': site.workPage, '/about': site.about, '/guides': site.guides, '/faq': site.faqPage, '/privacy': site.privacy,
  '/contact': (q) => site.contactPage({ service: q.get('service') || '' }), '/creators': () => site.creators(), '/careers': () => site.careers()
};
const moved = { '/index.html': '/', '/portfolio': '/work', '/clients': '/work', '/why': '/about', '/blog': '/guides', '/influencers': '/creators', '/privacy-policy': '/privacy' };
const plain = { '/robots.txt': [site.robots, 'text/plain; charset=utf-8'], '/sitemap.xml': [site.sitemap, 'application/xml; charset=utf-8'], '/llms.txt': [() => site.llms(), 'text/plain; charset=utf-8'], '/llms-full.txt': [() => site.llms(true), 'text/plain; charset=utf-8'],
  '/site.webmanifest': [() => JSON.stringify({ name: 'Brand Set Go', short_name: 'Brand Set Go', start_url: '/', display: 'browser', background_color: '#ffffff', theme_color: '#ff4a1c', icons: [192, 512].map((s) => ({ src: `/img/icon-${s}.png`, sizes: `${s}x${s}`, type: 'image/png' })) }), 'application/manifest+json'] };

async function handle(req, res) {
  const u = new URL(req.url.replace(/^\/{2,}/, '/'), 'http://x');
  let p; try { p = decodeURIComponent(u.pathname); } catch { return send(req, res, 400, site.notFound()); }
  const q = u.searchParams, ua = req.headers['user-agent'] || '', read = req.method === 'GET' || req.method === 'HEAD';

  if (p === '/healthz') return send(req, res, 200, 'ok', { 'Content-Type': 'text/plain', 'Cache-Control': 'no-store' });
  // brandsetgo.in and www.brandsetgo.in must not compete in search, so one redirects to the other.
  const host = String(req.headers.host || '').toLowerCase();
  if (read && host !== canonical.host && host.replace(/^www\./, '') === canonical.host.replace(/^www\./, '')) return redirect(res, SITE_URL + u.pathname + u.search, 301);
  if (read && p.length > 1 && p.endsWith('/')) return redirect(res, (u.pathname.replace(/\/+$/, '') || '/') + u.search, 301);

  if (p === '/admin' || p.startsWith('/admin/')) return adminRoute(req, res, p, q);

  if (req.method === 'POST') {
    if (p === '/api/e') {
      const raw = await body(req, 4e3), ip = ipOf(req);
      // Bots and logged-in admins are not counted.
      if (!isBot(ua) && eventOk(ip) && !auth.session(cookie(req))) { try { const e = JSON.parse(raw.toString()); if (e && typeof e === 'object') track(e, { ip, ua, country: req.headers['cf-ipcountry'] }); } catch { /* malformed event */ } }
      res.writeHead(204, SECURITY); return res.end();
    }
    const kind = p.startsWith('/forms/') ? p.slice(7) : '';
    if (Object.hasOwn(forms, kind)) return submitForm(req, res, kind);
    return send(req, res, 404, site.notFound());
  }
  if (!read) return send(req, res, 405, 'Method not allowed', { Allow: 'GET, HEAD, POST', 'Content-Type': 'text/plain' });

  if (/^\/(css|js|img|fonts)\//.test(p) && staticFile(req, res, PUBLIC, p, q.has('v'))) return;
  if (p.startsWith('/uploads/') && staticFile(req, res, path.join(DATA_DIR, 'uploads'), p.slice(9), true)) return;
  if (p === '/favicon.ico' && staticFile(req, res, PUBLIC, 'img/icon-48.png')) return;
  if (Object.hasOwn(plain, p)) { logBot(ua, p); return send(req, res, 200, plain[p][0](), { 'Content-Type': plain[p][1], 'Cache-Control': 'public, max-age=3600' }); }
  if (Object.hasOwn(moved, p)) return redirect(res, moved[p], 301);
  if (/^\/forms\/(brand|creator|career)$/.test(p)) return redirect(res, forms[p.slice(7)].path);

  let out = null, m;
  if (Object.hasOwn(pages, p)) out = pages[p](q);
  else if (p === '/thank-you') out = site.thanks(q.get('for'));
  else if ((m = p.match(/^\/(services|work|guides)\/([^/]+)$/))) out = { services: site.servicePage, work: site.projectPage, guides: site.guide }[m[1]](m[2]);
  if (out) logBot(ua, p);
  send(req, res, out ? 200 : 404, out || site.notFound(), { 'Cache-Control': 'no-cache' });
}

await auth.ensureAdmin();
prune();
setInterval(prune, 24 * 3600e3).unref();

const server = http.createServer((req, res) => {
  handle(req, res).catch((e) => {
    if (!e.status) console.error(new Date().toISOString(), req.method, req.url, e);
    if (res.headersSent) return res.end();
    send(req, res, e.status || 500, e.status === 413 ? 'That is too large.' : 'Something went wrong. Please try again.', { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' });
  });
});
server.requestTimeout = 30e3;
server.listen(PORT, () => console.log(`Brand Set Go is running on http://localhost:${server.address().port}`));
for (const sig of ['SIGTERM', 'SIGINT']) process.on(sig, () => { server.close(() => process.exit(0)); server.closeIdleConnections(); setTimeout(() => process.exit(0), 5000).unref(); });
