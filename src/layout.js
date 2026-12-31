import fs from 'node:fs';
import path from 'node:path';
import { SITE_URL, STATIC, SHEET_URL, GA_ID } from './config.js';
import { esc, sha } from './util.js';
import { company, contact, digits, services } from './content.js';
import { setting } from './db.js';

export const PUBLIC = path.resolve(import.meta.dirname, '../public');
const versions = new Map();
export const asset = (p) => {
  if (!versions.has(p)) versions.set(p, sha(fs.readFileSync(path.join(PUBLIC, p))).slice(0, 10));
  return `${p}?v=${versions.get(p)}`;
};
export const abs = (p) => (/^https?:/.test(p) ? p : SITE_URL + (p === '/' ? '/' : p));
const ld = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;

export const ORG = `${SITE_URL}/#organization`;
export function orgSchema() {
  const c = contact();
  return {
    '@type': 'Organization', '@id': ORG, name: company.name, url: `${SITE_URL}/`, description: company.summary,
    logo: { '@type': 'ImageObject', url: abs('/img/logo.png'), width: 700, height: 500 }, image: abs('/img/og.png'),
    email: c.email, telephone: c.phone, founder: { '@type': 'Person', name: company.founder }, areaServed: { '@type': 'Country', name: 'India' },
    contactPoint: { '@type': 'ContactPoint', contactType: 'sales', email: c.email, telephone: c.phone, areaServed: 'IN' },
    knowsAbout: services.map((s) => s.name), sameAs: [c.instagram, c.linkedin, c.youtube, c.facebook].filter(Boolean)
  };
}
export const crumbSchema = (items) => ({ '@type': 'BreadcrumbList', itemListElement: [['Home', '/'], ...items].map(([name, url], i) => ({ '@type': 'ListItem', position: i + 1, name, item: abs(url) })) });
export const faqSchema = (list) => ({ '@type': 'FAQPage', mainEntity: list.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) });

export const crumbs = (items) => `<nav class="crumbs" aria-label="Breadcrumb"><ol><li><a href="/">Home</a></li>${items.map(([n, u], i) => (i === items.length - 1 ? `<li aria-current="page">${esc(n)}</li>` : `<li><a href="${u}">${esc(n)}</a></li>`)).join('')}</ol></nav>`;
export const faqList = (list) => `<div class="faq">${list.map(([q, a]) => `<details><summary data-track="FAQ: ${esc(q)}"><h3>${esc(q)}</h3></summary><p>${esc(a)}</p></details>`).join('')}</div>`;

const nav = [['/services', 'Services'], ['/work', 'Work'], ['/about', 'About'], ['/guides', 'Guides'], ['/creators', 'For creators']];

export function page({ title, description, path: p, body, schema = [], noindex = false, type = 'website', image = '/img/og.png', cls = '' }) {
  const c = contact();
  const full = title.includes(company.name) ? title : `${title} | ${company.name}`;
  const wa = `https://wa.me/${digits(c.phone)}`;
  const on = (u) => (p === u ? ' aria-current="page"' : p.startsWith(u + '/') ? ' class="in"' : '');
  const social = [['Instagram', c.instagram], ['LinkedIn', c.linkedin], ['YouTube', c.youtube], ['Facebook', c.facebook]].filter(([, u]) => u);
  const verify = [['google-site-verification', setting('verify_google')], ['msvalidate.01', setting('verify_bing')]].filter(([, v]) => v);
  return `<!DOCTYPE html>
<html lang="en-IN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(full)}</title>
<meta name="description" content="${esc(description)}">
<meta name="robots" content="${noindex ? 'noindex, follow' : 'index, follow, max-image-preview:large, max-snippet:-1'}">
${noindex ? '' : `<link rel="canonical" href="${esc(abs(p))}">`}
${verify.map(([n, v]) => `<meta name="${n}" content="${esc(v)}">`).join('\n')}
<meta property="og:site_name" content="${company.name}"><meta property="og:locale" content="en_IN"><meta property="og:type" content="${type}">
<meta property="og:title" content="${esc(full)}"><meta property="og:description" content="${esc(description)}"><meta property="og:url" content="${esc(abs(p))}">
<meta property="og:image" content="${esc(abs(image))}"><meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0d0d0f">
<link rel="icon" href="/img/icon-48.png" sizes="48x48"><link rel="icon" href="/img/icon-192.png" sizes="192x192"><link rel="apple-touch-icon" href="/img/icon-180.png"><link rel="manifest" href="/site.webmanifest">
<link rel="preload" href="/fonts/syne.woff2" as="font" type="font/woff2" crossorigin><link rel="preload" href="/fonts/anek.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${asset('/css/site.css')}">
<script src="${asset('/js/site.js')}" defer></script>
${ld({ '@context': 'https://schema.org', '@graph': [orgSchema(), { '@type': 'WebSite', '@id': `${SITE_URL}/#website`, url: `${SITE_URL}/`, name: company.name, publisher: { '@id': ORG }, inLanguage: 'en-IN' }, ...schema] })}
</head>
<body class="${cls}"${STATIC ? ` data-static data-sheet="${esc(SHEET_URL)}" data-ga="${esc(GA_ID)}" data-wa="${digits(c.phone)}"` : ''}>
<a class="skip" href="#main">Skip to content</a>
<header class="top">
  <a class="logo" href="/" aria-label="Brand Set Go home"><img src="/img/logo-white.webp" alt="Brand Set Go" width="420" height="300"></a>
  <button class="burger" type="button" aria-expanded="false" aria-controls="menu">Menu</button>
  <nav id="menu" aria-label="Main">${nav.map(([u, n]) => `<a href="${u}"${on(u)}>${n}</a>`).join('')}</nav>
  <a class="btn" href="/contact" data-track="Header: Get a quote">Get a quote</a>
</header>
<main id="main">
${body}
</main>
<footer class="site">
  <div class="wrap foot">
    <div class="fbrand"><img src="/img/logo-white.webp" alt="Brand Set Go" width="420" height="300" loading="lazy"><p>Run by youth. Driven by young minds. Working with brands across India.</p></div>
    <div><h2>Services</h2><ul>${services.map((s) => `<li><a href="/services/${s.slug}">${s.name}</a></li>`).join('')}</ul></div>
    <div><h2>Company</h2><ul><li><a href="/about">About</a></li><li><a href="/work">Work</a></li><li><a href="/guides">Guides</a></li><li><a href="/faq">FAQ</a></li><li><a href="/careers">Careers</a></li><li><a href="/creators">For creators</a></li></ul></div>
    <div><h2>Talk to us</h2><ul><li><a href="mailto:${esc(c.email)}">${esc(c.email)}</a></li><li><a href="tel:+${digits(c.phone)}">${esc(c.phone)}</a></li><li><a href="${wa}">WhatsApp</a></li>${social.map(([n, u]) => `<li><a href="${esc(u)}" rel="noopener">${n}</a></li>`).join('')}</ul></div>
  </div>
  <div class="wrap legal"><span>© ${new Date().getFullYear()} Brand Set Go</span><a href="/privacy">Privacy</a>${STATIC && GA_ID ? '<button type="button" data-consent>Cookie choices</button>' : ''}</div>
</footer>
${STATIC && GA_ID ? `<div class="consent" id="consent" role="region" aria-label="Cookie choice" hidden><p>May we use Google Analytics cookies to see how people use this site? <a href="/privacy">Privacy</a></p><div><button class="btn" type="button" data-choice="yes">Allow</button><button class="btn" type="button" data-choice="no">No thanks</button></div></div>` : ''}
<div class="buddy" id="buddy">
  <div class="bubble" id="bubble" hidden><p>Hi! What do you need?</p><a href="/contact" data-track="Mascot: Get a quote">Get a quote</a><a href="${wa}" data-track="Mascot: WhatsApp">Chat on WhatsApp</a><a href="/creators" data-track="Mascot: I am a creator">I’m a creator</a></div>
  <button type="button" aria-expanded="false" aria-controls="bubble" aria-label="Quick help" data-track="Mascot opened"><img src="/img/mascot-sm.webp" alt="" width="213" height="321"></button>
</div>
</body>
</html>`;
}
