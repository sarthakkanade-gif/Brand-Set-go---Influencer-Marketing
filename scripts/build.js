// Writes the whole website to dist/ as plain files, for Netlify. Settings: site.settings.json.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const s = { ...JSON.parse(fs.readFileSync(path.join(root, 'site.settings.json'), 'utf8')) };
for (const [k, e] of [['sheetUrl', 'SHEET_URL'], ['analyticsId', 'GA_ID']]) if (process.env[e] !== undefined) s[k] = process.env[e];
if (s.sheetUrl && !/^https:\/\/script\.google\.com\/[\w./-]+\/exec$/.test(s.sheetUrl)) throw new Error('sheetUrl must be the Apps Script web app address ending in /exec');
if (s.analyticsId && !/^G-[A-Z0-9]+$/.test(s.analyticsId)) throw new Error('analyticsId must look like G-XXXXXXXXXX');

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'bsg-build-'));
for (const k of Object.keys(process.env)) if (k.startsWith('RAILWAY_')) delete process.env[k];
Object.assign(process.env, { STATIC_SITE: '1', SITE_URL: s.siteUrl, SHEET_URL: s.sheetUrl, GA_ID: s.analyticsId, DATA_DIR: tmp, RUN_AS_UID: '' });
const site = await import('../src/pages.js');
const { services, forms } = await import('../src/content.js');
const { db } = await import('../src/db.js');

const out = path.resolve(root, process.env.OUT_DIR || 'dist');
fs.rmSync(out, { recursive: true, force: true });
fs.cpSync(path.join(root, 'public'), out, { recursive: true, filter: (f) => !/admin\.(css|js)$/.test(f) });
const write = (f, t) => { const p = path.join(out, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, t); };

const fixed = { '/': site.home, '/services': site.servicesPage, '/work': site.workPage, '/about': site.about, '/guides': site.guides, '/faq': site.faqPage, '/creators': site.creators, '/careers': site.careers, '/contact': site.contactPage, '/privacy': site.privacy };
for (const s of services) fixed[`/services/${s.slug}`] = () => site.servicePage(s.slug);
let n = 0;
for (const p of site.pagePaths()) {
  const html = fixed[p] ? fixed[p]() : p.startsWith('/guides/') ? site.guide(p.slice(8)) : site.projectPage(p.slice(6));
  write(p === '/' ? 'index.html' : `${p.slice(1)}.html`, html); n++;
}
for (const k of Object.keys(forms)) write(`thank-you/${k}.html`, site.thanks(k));
write('404.html', site.notFound());
write('robots.txt', site.robots());
write('sitemap.xml', site.sitemap());
write('llms.txt', site.llms());
write('llms-full.txt', site.llms(true));
write('site.webmanifest', JSON.stringify({ name: 'Brand Set Go', short_name: 'Brand Set Go', start_url: '/', display: 'browser', background_color: '#ffffff', theme_color: '#ff4a1c', icons: [192, 512].map((x) => ({ src: `/img/icon-${x}.png`, sizes: `${x}x${x}`, type: 'image/png' })) }));

const host = new URL(s.siteUrl).host, other = host.startsWith('www.') ? host.slice(4) : `www.${host}`;
write('_redirects', `https://${other}/*  ${s.siteUrl}/:splat  301!
/portfolio  /work  301
/clients  /work  301
/why  /about  301
/blog  /guides  301
/influencers  /creators  301
/privacy-policy  /privacy  301
/favicon.ico  /img/icon-48.png  200
`);
write('_headers', `/*
  Content-Security-Policy: default-src 'self'; img-src 'self' https: data:; style-src 'self' 'unsafe-inline'; script-src 'self' https://www.googletagmanager.com; connect-src 'self' https://script.google.com https://script.googleusercontent.com https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com; font-src 'self'; form-action 'self' https://script.google.com https://script.googleusercontent.com; frame-ancestors 'none'; base-uri 'none'; object-src 'none'
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=()
/css/*
  Cache-Control: public, max-age=31536000, immutable
/js/*
  Cache-Control: public, max-age=31536000, immutable
/fonts/*
  Cache-Control: public, max-age=31536000, immutable
/img/*
  Cache-Control: public, max-age=604800
`);
db.close();
fs.rmSync(tmp, { recursive: true, force: true });
console.log(`Built ${n} pages into ${path.relative(root, out) || out}`);
if (!s.sheetUrl) console.warn('sheetUrl is empty: forms will open WhatsApp instead of saving to the Google Sheet.');
if (!s.analyticsId) console.warn('analyticsId is empty: visits and clicks will not be counted.');
