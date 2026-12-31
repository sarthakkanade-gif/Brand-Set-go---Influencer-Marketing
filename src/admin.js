import { all, get, run, setting, setSetting } from './db.js';
import { esc, fmtDate, fmtTime, slugify, sha } from './util.js';
import { asset } from './layout.js';
import { report } from './analytics.js';
import { services, contact, priceOf, forms } from './content.js';

const TYPES = { brand: 'Brand enquiry', creator: 'Creator', career: 'Job application' };
const STATUS = { new: 'New', contacted: 'Contacted', won: 'Won', closed: 'Closed', spam: 'Spam' };
const num = (n) => Number(n).toLocaleString('en-IN');

function shell({ title, s, tab, body, msg }) {
  const unread = get('SELECT COUNT(*) n FROM leads WHERE seen=0').n;
  const tabs = [['', 'Overview'], ['leads', `Form responses${unread ? ` <b class="n">${unread}</b>` : ''}`], ['clicks', 'Clicks'], ['ai', 'AI and search'], ['posts', 'Guides'], ['projects', 'Work'], ['testimonials', 'Testimonials'], ['settings', 'Settings']];
  return `<!DOCTYPE html><html lang="en-IN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex, nofollow"><title>${esc(title)} | Admin</title><link rel="icon" href="/img/icon-48.png"><link rel="stylesheet" href="${asset('/css/admin.css')}"><script src="${asset('/js/admin.js')}" defer></script></head><body${s ? ` data-csrf="${s.csrf}"` : ' class="out"'}>
${s ? `<header><a href="/admin" class="brand"><img src="/img/logo-white.webp" alt="Brand Set Go admin" width="420" height="300"></a><nav aria-label="Admin">${tabs.map(([k, n]) => `<a href="/admin${k ? '/' + k : ''}"${k === tab ? ' aria-current="page"' : ''}>${n}</a>`).join('')}</nav><div class="me"><a href="/" target="_blank" rel="noopener">View website</a><form method="post" action="/admin/logout">${csrf(s)}<button class="text">Log out</button></form></div></header>` : ''}
<main>${msg ? `<p class="flash" role="status">${esc(msg)}</p>` : ''}${body}</main></body></html>`;
}
const csrf = (s) => `<input type="hidden" name="_csrf" value="${s.csrf}">`;

export const loginPage = (err = '') => shell({ title: 'Log in', body: `<form class="login" method="post" action="/admin/login"><img src="/img/logo.webp" alt="Brand Set Go" width="420" height="300"><h1>Admin</h1>${err ? `<p class="bad" role="alert">${esc(err)}</p>` : ''}<label>Email<input name="email" type="email" autocomplete="username" required autofocus></label><label>Password<input name="password" type="password" autocomplete="current-password" required></label><button>Log in</button></form>` });

/* ---------- Charts ---------- */
const day = (d) => new Date(d + 'T00:00:00Z').toLocaleDateString('en-IN', { timeZone: 'UTC', day: 'numeric', month: 'short' });
function nice(max) {
  if (max <= 4) return 4;
  const p = 10 ** Math.floor(Math.log10(max / 4));
  const step = [1, 2, 2.5, 5, 10].map((x) => x * p).find((x) => x * 4 >= max && Number.isInteger(x)) || Math.ceil(max / 4);
  return step * 4;
}
function lineChart(id, label, days, vals) {
  const W = 560, H = 230, l = 48, r = 14, t = 14, b = 28;
  const max = nice(Math.max(...vals));
  const x = (i) => l + (i * (W - l - r)) / Math.max(1, vals.length - 1), y = (v) => t + (1 - v / max) * (H - t - b);
  const pts = vals.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`);
  const every = Math.ceil(days.length / 5), last = vals.length - 1;
  return `<figure class="chart" id="${id}" data-label="${label}" data-days='${JSON.stringify(days.map(day))}' data-vals='${JSON.stringify(vals)}'>
<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${label} per day, ${day(days[0])} to ${day(days[last])}" tabindex="0">
${[0, 1, 2, 3, 4].map((k) => { const v = (max / 4) * k; return `<line class="grid" x1="${l}" x2="${W - r}" y1="${y(v)}" y2="${y(v)}"/><text x="${l - 8}" y="${y(v) + 4}" text-anchor="end">${num(v)}</text>`; }).join('')}
${days.map((d, i) => ((last - i) % every ? '' : `<text x="${x(i).toFixed(1)}" y="${H - 6}" text-anchor="${i === last ? 'end' : i ? 'middle' : 'start'}">${day(d)}</text>`)).join('')}
<path class="area" d="M${x(0)},${y(0)}L${pts.join('L')}L${x(last)},${y(0)}Z"/><polyline class="line" points="${pts.join(' ')}"/>
<circle class="end" cx="${x(last)}" cy="${y(vals[last])}" r="4.5"/><line class="cross" y1="${t}" y2="${H - b}" hidden/><circle class="dot" r="5" hidden/></svg><div class="tip" hidden></div></figure>
<details class="data"><summary>Show as table</summary><div class="scroll"><table><thead><tr><th>Day</th><th class="r">${label}</th></tr></thead><tbody>${days.map((d, i) => `<tr><td>${day(d)}</td><td class="r">${num(vals[i])}</td></tr>`).reverse().join('')}</tbody></table></div></details>`;
}
function bars(title, rows, empty = 'Nothing recorded in this period yet.', unit = '') {
  const max = Math.max(1, ...rows.map((r) => r.n)), sum = rows.reduce((a, r) => a + r.n, 0);
  return `<section class="card"><h2>${title}</h2>${unit ? `<p class="sub">${unit}</p>` : ''}${rows.length ? `<ol class="bars">${rows.map((r) => `<li title="${esc(r.label)}: ${num(r.n)} (${Math.round((r.n / sum) * 100)}% of those listed)"><span class="bl">${esc(r.label || 'Unknown')}</span><span class="track"><i style="width:${((r.n / max) * 100).toFixed(1)}%"></i></span><b>${num(r.n)}</b></li>`).join('')}</ol>` : `<p class="empty">${empty}</p>`}</section>`;
}
const RANGES = [[1, 'Today'], [7, '7 days'], [30, '30 days'], [90, '90 days'], [365, '1 year']];
const range = (q) => { const d = Number(q.get('days')); return RANGES.some(([n]) => n === d) ? d : 30; };
const picker = (path, d) => `<nav class="range" aria-label="Date range">${RANGES.map(([n, t]) => `<a href="${path}?days=${n}"${n === d ? ' aria-current="true"' : ''}>${t}</a>`).join('')}</nav>`;

/* ---------- Pages ---------- */
function overview(s, q) {
  const d = range(q), r = report(d);
  const tile = (label, k, help) => {
    const a = r.now[k], b = r.prev[k];
    const delta = b ? Math.round(((a - b) / b) * 100) : null;
    return `<div class="tile"><span>${label}</span><strong>${num(a)}</strong><small class="${delta === null || !delta ? '' : delta > 0 ? 'up' : 'down'}">${delta === null ? help : `${delta > 0 ? '▲ +' : delta < 0 ? '▼ ' : ''}${delta}% vs previous ${d === 1 ? 'day' : d + ' days'}`}</small></div>`;
  };
  const rate = r.now.visitors ? ((r.now.leads / r.now.visitors) * 100).toFixed(1) + '%' : '–';
  const recent = all('SELECT * FROM leads ORDER BY ts DESC LIMIT 6');
  return shell({ title: 'Overview', s, tab: '', body: `
<div class="bar"><div><h1>Overview</h1><p class="sub"><i class="live"></i>${r.active === 1 ? '1 person' : `${num(r.active)} people`} on the website in the last 5 minutes</p></div>${picker('/admin', d)}</div>
<div class="tiles">${tile('Visitors', 'visitors', 'Counted once per day')}${tile('Page views', 'views', 'Every page opened')}${tile('Clicks', 'clicks', 'Buttons and links')}${tile('Form responses', 'leads', 'Enquiries and applications')}<div class="tile"><span>Response rate</span><strong>${rate}</strong><small>Forms sent per visitor</small></div></div>
${d > 1 ? `<div class="grid2 wide1"><section class="card"><h2>Visitors per day</h2>${lineChart('c1', 'Visitors', r.list, r.visitors)}</section><section class="card"><h2>Form responses per day</h2>${lineChart('c2', 'Form responses', r.list, r.leadsDaily)}</section></div>` : ''}
<section class="card"><div class="bar"><h2>Latest form responses</h2><a href="/admin/leads">See all</a></div>${leadTable(recent)}</section>
<div class="grid2">${bars('Top pages', r.pages, undefined, 'Page views')}${bars('Where visits come from', r.channels, undefined, 'Visits')}${bars('Top websites and campaigns sending visits', r.sources, undefined, 'Visits')}${bars('Most clicked', r.clicks, undefined, 'Clicks')}${bars('Devices', r.devices, undefined, 'Visitors')}${bars('Where form responses come from', r.leadChannels, undefined, 'Responses')}${r.countries.length ? bars('Countries', r.countries, undefined, 'Visitors') : ''}${r.campaigns.length ? bars('UTM campaigns', r.campaigns, undefined, 'Visits') : ''}</div>` });
}
const leadTable = (rows) => (rows.length ? `<div class="scroll"><table class="leads"><thead><tr><th>Name</th><th>Type</th><th>Looking for</th><th>Came from</th><th>Status</th><th>Received</th></tr></thead><tbody>${rows.map((l) => { const x = JSON.parse(l.data); return `<tr class="${l.seen ? '' : 'unread'}"><td><a href="/admin/leads/${l.id}">${esc(l.name)}</a>${x.company ? `<br><small>${esc(x.company)}</small>` : ''}</td><td>${TYPES[l.type]}</td><td>${esc(x.service || x.niche || x.role || '')}</td><td>${esc(l.channel)}</td><td><span class="st ${l.status}">${STATUS[l.status]}</span></td><td>${fmtTime(l.ts)}</td></tr>`; }).join('')}</tbody></table></div>` : '<p class="empty">No responses yet. New ones from the contact, creators and careers forms appear here.</p>');

function leadFilter(q) {
  const w = ['1=1'], a = [];
  if (TYPES[q.get('type')]) { w.push('type=?'); a.push(q.get('type')); }
  if (STATUS[q.get('status')]) { w.push('status=?'); a.push(q.get('status')); }
  const s = (q.get('q') || '').trim().slice(0, 100);
  if (s) { w.push("(name LIKE ? ESCAPE '\\' OR email LIKE ? ESCAPE '\\' OR phone LIKE ? ESCAPE '\\' OR data LIKE ? ESCAPE '\\')"); const k = `%${s.replace(/[\\%_]/g, '\\$&')}%`; a.push(k, k, k, k); }
  return { where: w.join(' AND '), args: a };
}
function leads(s, q, msg) {
  const { where, args } = leadFilter(q), PER = 50;
  const total = get(`SELECT COUNT(*) n FROM leads WHERE ${where}`, ...args).n;
  const p = Math.max(1, Math.floor(Number(q.get('page'))) || 1);
  const rows = all(`SELECT * FROM leads WHERE ${where} ORDER BY ts DESC LIMIT ? OFFSET ?`, ...args, PER, (p - 1) * PER);
  const link = (n) => { const u = new URLSearchParams(q); u.delete('msg'); u.set('page', n); return `/admin/leads?${esc(u)}`; };
  const opt = (o, v, all) => `<option value="">${all}</option>${Object.entries(o).map(([k, n]) => `<option value="${k}"${k === v ? ' selected' : ''}>${n}</option>`).join('')}`;
  const csvQ = new URLSearchParams(q); csvQ.delete('msg');
  return shell({ title: 'Form responses', s, tab: 'leads', msg, body: `<div class="bar"><h1>Form responses</h1><a class="button ghost" href="/admin/leads.csv?${esc(csvQ)}">Download CSV</a></div>
<form class="filters" method="get"><label>Search<input name="q" type="search" value="${esc(q.get('q'))}" placeholder="Name, email, phone or text"></label><label>Type<select name="type">${opt(TYPES, q.get('type'), 'All types')}</select></label><label>Status<select name="status">${opt(STATUS, q.get('status'), 'Any status')}</select></label><button>Filter</button></form>
<section class="card">${total || !(q.get('q') || q.get('type') || q.get('status')) ? leadTable(rows) : '<p class="empty">Nothing matches these filters.</p>'}</section>${total > PER ? `<p class="pager">${p > 1 ? `<a href="${link(p - 1)}">Newer</a>` : ''}<span>Page ${p} of ${Math.ceil(total / PER)}</span>${p * PER < total ? `<a href="${link(p + 1)}">Older</a>` : ''}</p>` : ''}` });
}
function lead(s, id, msg) {
  const l = get('SELECT * FROM leads WHERE id=?', id);
  if (!l) return null;
  if (!l.seen) run('UPDATE leads SET seen=1 WHERE id=?', id);
  const x = JSON.parse(l.data), ph = l.phone.replace(/\D/g, ''), wa = ph.length === 10 ? '91' + ph : ph;
  return shell({ title: l.name, s, tab: 'leads', msg, body: `<p><a href="/admin/leads">Back to form responses</a></p><div class="bar"><h1>${esc(l.name)}</h1><div class="acts"><a class="button" href="mailto:${esc(encodeURIComponent(l.email).replace('%40', '@'))}">Email</a>${wa ? `<a class="button ghost" href="https://wa.me/${wa}" target="_blank" rel="noopener">WhatsApp</a><a class="button ghost" href="tel:${esc(l.phone.replace(/[^\d+]/g, ''))}">Call</a>` : ''}</div></div>
<div class="grid2 lead"><section class="card"><h2>${TYPES[l.type]}</h2><dl>${forms[l.type].fields.map((f) => `<div><dt>${f.label}</dt><dd>${esc(x[f.name] || '–').replace(/\n/g, '<br>')}</dd></div>`).join('')}</dl></section>
<div><section class="card"><h2>Follow-up</h2><form method="post" class="stack">${csrf(s)}<label>Status<select name="status">${Object.entries(STATUS).map(([k, n]) => `<option value="${k}"${k === l.status ? ' selected' : ''}>${n}</option>`).join('')}</select></label><label>Private notes<textarea name="notes" rows="6">${esc(l.notes)}</textarea></label><button>Save</button></form></section>
<section class="card"><h2>How they found you</h2><dl><div><dt>Received</dt><dd>${fmtTime(l.ts)}</dd></div><div><dt>Channel</dt><dd>${esc(l.channel)}</dd></div><div><dt>Source</dt><dd>${esc(l.referrer || '–')}</dd></div><div><dt>First page</dt><dd>${esc(l.landing || '–')}</dd></div></dl></section>
<form method="post" action="/admin/leads/${l.id}/delete" data-confirm="Delete this response for good?">${csrf(s)}<button class="text danger">Delete this response</button></form></div></div>` });
}
export function leadsCsv(q) {
  const { where, args } = leadFilter(q);
  const rows = all(`SELECT * FROM leads WHERE ${where} ORDER BY ts DESC`, ...args);
  const keys = [...new Set(Object.values(forms).flatMap((f) => f.fields.map((x) => x.name)))].filter((k) => !['name', 'email', 'phone'].includes(k));
  // A leading apostrophe stops spreadsheets running a visitor's text as a formula.
  const cell = (v) => { let t = String(v ?? ''); if (/^[=+\-@\t\r]/.test(t)) t = "'" + t; return `"${t.replace(/"/g, '""')}"`; };
  const out = [['received', 'type', 'status', 'name', 'email', 'phone', ...keys, 'channel', 'source', 'first page', 'notes']];
  for (const l of rows) { const x = JSON.parse(l.data); out.push([fmtTime(l.ts), TYPES[l.type], STATUS[l.status], l.name, l.email, l.phone, ...keys.map((k) => x[k]), l.channel, l.referrer, l.landing, l.notes]); }
  return '\ufeff' + out.map((r) => r.map(cell).join(',')).join('\r\n');
}
function clicksPage(s, q) {
  const d = range(q), r = report(d);
  return shell({ title: 'Clicks', s, tab: 'clicks', body: `<div class="bar"><div><h1>Clicks</h1><p class="sub">${num(r.now.clicks)} clicks on buttons, links and forms</p></div>${picker('/admin/clicks', d)}</div>${d > 1 ? `<section class="card"><h2>Clicks per day</h2>${lineChart('c1', 'Clicks', r.list, r.clicksDaily)}</section>` : ''}
<section class="card"><h2>What people click</h2>${r.clickPages.length ? `<div class="scroll"><table><thead><tr><th>Clicked</th><th>On page</th><th>Goes to</th><th class="r">Clicks</th><th class="r">Visitors</th></tr></thead><tbody>${r.clickPages.map((c) => `<tr><td>${esc(c.label)}</td><td>${esc(c.path)}</td><td class="u">${esc(c.href)}</td><td class="r">${num(c.n)}</td><td class="r">${num(c.people)}</td></tr>`).join('')}</tbody></table></div>` : '<p class="empty">No clicks recorded in this period yet.</p>'}</section>` });
}
function ai(s, q) {
  const d = range(q), r = report(d);
  const aiVisits = r.channels.find((c) => c.label === 'AI assistants')?.n || 0, se = r.channels.find((c) => c.label === 'Search')?.n || 0;
  return shell({ title: 'AI and search', s, tab: 'ai', body: `<div class="bar"><div><h1>AI and search</h1><p class="sub">Whether search engines and AI assistants read your site, and whether they send people to it</p></div>${picker('/admin/ai', d)}</div>
<div class="tiles"><div class="tile"><span>Visits from AI assistants</span><strong>${num(aiVisits)}</strong><small>ChatGPT, Perplexity, Gemini and others</small></div><div class="tile"><span>Visits from search</span><strong>${num(se)}</strong><small>Google, Bing and others</small></div><div class="tile"><span>Crawler page reads</span><strong>${num(r.bots.reduce((a, b) => a + b.n, 0))}</strong><small>Known AI and search crawlers</small></div></div>
<div class="grid2">${bars('Crawlers reading your site', r.bots, 'No known crawlers yet. After launch, submit your sitemap in Google Search Console and Bing Webmaster Tools.', 'Pages read')}${bars('Pages they read most', r.botPages, undefined, 'Pages read')}</div><p class="sub">Crawlers are recognised by the name they give, which can be faked, so treat these as a guide.</p>` });
}

/* ---------- Content ---------- */
const TABLES = {
  posts: { one: 'guide', many: 'Guides', view: '/guides/', cols: ['title', 'description', 'body'], order: 'created DESC', slug: true,
    fields: [['title', 'Title', { req: 1, max: 160 }], ['slug', 'Web address', { hint: 'Leave empty to create it from the title. Changing it breaks old links.' }], ['description', 'Summary for Google and share cards', { area: 2, req: 1, max: 300, hint: 'Aim for 120 to 160 characters.' }], ['body', 'Article', { area: 24, req: 1, md: 1 }]] },
  projects: { one: 'project', many: 'Work', view: '/work/', cols: ['title', 'client', 'service', 'summary', 'body', 'image', 'sort'], order: 'sort, id', slug: true,
    fields: [['title', 'Title', { req: 1, max: 160 }], ['slug', 'Web address', { hint: 'Leave empty to create it from the title.' }], ['client', 'Client', { req: 1 }], ['service', 'Service', { service: 1 }], ['summary', 'Short summary', { area: 2, req: 1, max: 300 }], ['image', 'Picture', { image: 1 }], ['body', 'Case study', { area: 16, md: 1, hint2: 'When this is filled in, the project gets its own page. Real numbers work best: creators, reach, views.' }], ['sort', 'Position', { num: 1, hint: 'Lower numbers show first.' }]] },
  testimonials: { one: 'testimonial', many: 'Testimonials', cols: ['quote', 'name', 'role', 'sort'], order: 'sort, id',
    fields: [['quote', 'What they said', { area: 5, req: 1, max: 1000 }], ['name', 'Name', { req: 1 }], ['role', 'Role and company'], ['sort', 'Position', { num: 1, hint: 'Lower numbers show first.' }]] }
};
function listPage(s, t, msg) {
  const c = TABLES[t], rows = all(`SELECT * FROM ${t} ORDER BY ${c.order}`);
  return shell({ title: c.many, s, tab: t, msg, body: `<div class="bar"><h1>${c.many}</h1><a class="button" href="/admin/${t}/new">Add ${c.one}</a></div><section class="card">${rows.length ? `<div class="scroll"><table><thead><tr><th>${t === 'testimonials' ? 'Client' : 'Title'}</th><th>On website</th>${t === 'testimonials' ? '<th>Quote</th>' : '<th>Updated</th>'}</tr></thead><tbody>${rows.map((r) => `<tr><td><a href="/admin/${t}/${r.id}">${esc(r.title || r.name)}</a></td><td>${r.published ? 'Published' : 'Hidden'}</td><td>${r.quote ? esc(r.quote.slice(0, 90)) : fmtDate(r.updated)}</td></tr>`).join('')}</tbody></table></div>` : `<p class="empty">${t === 'testimonials' ? 'No testimonials yet. The section stays off the website until you add a real one.' : 'Nothing here yet.'}</p>`}</section>` });
}
function editPage(s, t, r, msg, err) {
  const c = TABLES[t], isNew = !r.id;
  const f = ([n, l, o = {}]) => {
    const v = esc(r[n] ?? (n === 'sort' ? 0 : ''));
    const at = `name="${n}"${o.req ? ' required' : ''}${o.max ? ` maxlength="${o.max}"` : ''}`;
    if (o.image) return `<label>${l}<input ${at} value="${v}" placeholder="Upload a picture below" id="image"></label><label class="upl">Upload a picture<input type="file" accept="image/png,image/jpeg,image/webp" data-upload="image"><small class="hint">JPG, PNG or WebP, up to 5 MB</small></label>`;
    const i = o.service ? `<select ${at}>${services.map((x) => `<option value="${x.slug}"${x.slug === r[n] ? ' selected' : ''}>${x.name}</option>`).join('')}</select>` : o.area ? `<textarea ${at} rows="${o.area}">${v}</textarea>` : `<input ${at}${o.num ? ' type="number"' : ''} value="${v}">`;
    return `<label>${l}${i}</label>${o.hint || o.hint2 ? `<p class="hint">${o.hint || o.hint2}</p>` : ''}${o.md ? '<p class="hint">Formatting: ## Heading, **bold**, - list item, [link text](https://…), | table | rows |</p>' : ''}`;
  };
  return shell({ title: isNew ? `Add ${c.one}` : r.title || r.name, s, tab: t, msg, body: `<p><a href="/admin/${t}">Back to ${c.many.toLowerCase()}</a></p><h1>${isNew ? `Add ${c.one}` : `Edit ${c.one}`}</h1>${err ? `<p class="bad" role="alert">${esc(err)}</p>` : ''}
<form method="post" action="/admin/${t}/${r.id || 'new'}" class="card stack">${csrf(s)}${c.fields.map(f).join('')}<label class="check"><input type="checkbox" name="published" value="1"${isNew || r.published ? ' checked' : ''}> Show on the website</label><div class="acts"><button>Save</button>${!isNew && r.published && c.view && (t === 'posts' || r.body) ? `<a href="${c.view}${esc(r.slug)}" target="_blank" rel="noopener">View page</a>` : ''}</div></form>
${isNew ? '' : `<form method="post" action="/admin/${t}/${r.id}/delete" data-confirm="Delete this ${c.one} for good?">${csrf(s)}<button class="text danger">Delete this ${c.one}</button></form>`}` });
}
function saveContent(t, id, b) {
  const c = TABLES[t], v = {};
  for (const [n, l, o = {}] of c.fields) {
    let x = String(b.get(n) ?? '').replace(/\r\n/g, '\n').trim();
    if (o.req && !x) return { err: `${l} is required.`, v: Object.fromEntries(b) };
    if (o.num) x = Math.trunc(Number(x)) || 0;
    if (o.image && x && !/^(\/(?!\/)|https:\/\/)/.test(x)) return { err: 'The picture must be an upload or an https link.', v: Object.fromEntries(b) };
    v[n] = x;
  }
  v.published = b.get('published') ? 1 : 0;
  if (c.slug) {
    v.slug = slugify(v.slug || v.title);
    if (!v.slug) return { err: 'Add a web address using English letters or numbers.', v };
    if (get(`SELECT id FROM ${t} WHERE slug=? AND id<>?`, v.slug, id || 0)) return { err: 'That web address is already used. Choose another.', v };
    v.updated = Date.now();
    if (t === 'posts' && !id) v.created = v.updated;
  }
  const k = Object.keys(v);
  if (id) run(`UPDATE ${t} SET ${k.map((x) => `${x}=?`).join(',')} WHERE id=?`, ...Object.values(v), id);
  else id = Number(run(`INSERT INTO ${t}(${k}) VALUES(${k.map(() => '?')})`, ...Object.values(v)).lastInsertRowid);
  return { id };
}

const SETTINGS = [['email', 'Email', 'email'], ['phone', 'Phone and WhatsApp, with country code', 'tel'], ['instagram', 'Instagram link', 'url'], ['linkedin', 'LinkedIn link', 'url'], ['youtube', 'YouTube link', 'url'], ['facebook', 'Facebook link', 'url']];
const VERIFY = [['verify_google', 'Google Search Console code'], ['verify_bing', 'Bing Webmaster Tools code']];
function settingsPage(s, msg, err) {
  const c = contact();
  return shell({ title: 'Settings', s, tab: 'settings', msg, body: `<h1>Settings</h1>${err ? `<p class="bad" role="alert">${esc(err)}</p>` : ''}<div class="grid2 lead"><form method="post" action="/admin/settings" class="card stack">${csrf(s)}<h2>Contact details</h2>${SETTINGS.map(([k, l, t]) => `<label>${l}<input name="${k}" type="${t}" value="${esc(c[k])}"${['email', 'phone'].includes(k) ? ' required' : ''}></label>`).join('')}
<h2>Starting prices (₹)</h2><p class="hint">Used on every page, in Google data and in the FAQ.</p>${services.map((x) => `<label>${x.name}, ${x.unit}<input name="price_${x.slug}" type="number" min="1" step="1" required value="${priceOf(x)}"></label>`).join('')}
<h2>Site verification</h2><p class="hint">Paste only the code inside content="…".</p>${VERIFY.map(([k, l]) => `<label>${l}<input name="${k}" value="${esc(setting(k))}"></label>`).join('')}<button>Save settings</button></form>
<form method="post" action="/admin/password" class="card stack">${csrf(s)}<h2>Change password</h2><p class="hint">Signed in as ${esc(s.email)}</p><label>Current password<input name="current" type="password" autocomplete="current-password" required></label><label>New password<input name="next" type="password" autocomplete="new-password" minlength="10" required></label><p class="hint">At least 10 characters. Other devices are logged out.</p><button>Change password</button></form></div>` });
}
export { settingsPage };
function saveSettings(b) {
  const out = {};
  for (const [k, l, t] of SETTINGS) {
    const v = String(b.get(k) || '').trim().slice(0, 300);
    if (t === 'url' && v && !/^https:\/\/[^\s"<>]+$/.test(v)) return `${l} must start with https://`;
    if (k === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return 'Enter a valid email address.';
    if (k === 'phone' && v.replace(/\D/g, '').length < 11) return 'Enter the phone number with its country code.';
    out[k] = v;
  }
  for (const x of services) { const n = Number(b.get(`price_${x.slug}`)); if (!Number.isInteger(n) || n < 1) return `Enter a whole number for ${x.name}.`; out[`price_${x.slug}`] = n; }
  for (const [k] of VERIFY) out[k] = String(b.get(k) || '').trim().slice(0, 200);
  for (const [k, v] of Object.entries(out)) setSetting(k, v);
  return '';
}

// Returns HTML, { redirect } or null for "not found".
export function adminGet(path, q, s) {
  const [a = '', id] = path.replace(/^\/admin\/?/, '').split('/'), msg = q.get('msg') === 'saved' ? 'Saved.' : q.get('msg') === 'deleted' ? 'Deleted.' : q.get('msg') === 'password' ? 'Password changed.' : '';
  if (a === '') return overview(s, q);
  if (a === 'leads') return id ? lead(s, Number(id) || 0, msg) : leads(s, q, msg);
  if (a === 'clicks') return clicksPage(s, q);
  if (a === 'ai') return ai(s, q);
  if (a === 'settings') return settingsPage(s, msg);
  if (Object.hasOwn(TABLES, a)) {
    if (!id) return listPage(s, a, msg);
    if (id === 'new') return editPage(s, a, {});
    const r = get(`SELECT * FROM ${a} WHERE id=?`, Number(id) || 0);
    return r ? editPage(s, a, r, msg) : null;
  }
  return null;
}
export function adminPost(path, b, s) {
  const [a, id, act] = path.replace(/^\/admin\/?/, '').split('/'), n = Number(id) || 0;
  if (a === 'leads' && n) {
    if (act === 'delete') { run('DELETE FROM leads WHERE id=?', n); return { redirect: '/admin/leads?msg=deleted' }; }
    if (act || !STATUS[b.get('status')]) return null;
    run('UPDATE leads SET status=?, notes=? WHERE id=?', b.get('status'), String(b.get('notes') || '').slice(0, 5000), n);
    return { redirect: `/admin/leads/${n}?msg=saved` };
  }
  if (a === 'settings') { const err = saveSettings(b); return err ? settingsPage(s, '', err) : { redirect: '/admin/settings?msg=saved' }; }
  if (Object.hasOwn(TABLES, a) && (n || id === 'new')) {
    if (n && !get(`SELECT id FROM ${a} WHERE id=?`, n)) return null;
    if (act === 'delete' && n) { run(`DELETE FROM ${a} WHERE id=?`, n); return { redirect: `/admin/${a}?msg=deleted` }; }
    if (act) return null;
    const r = saveContent(a, n, b);
    return r.err ? editPage(s, a, { ...r.v, id: n || undefined }, '', r.err) : { redirect: `/admin/${a}/${r.id}?msg=saved` };
  }
  return null;
}

const MAGIC = [['png', (b) => b.readUInt32BE(0) === 0x89504e47], ['jpg', (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff], ['webp', (b) => b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP']];
export function imageName(buf) {
  if (buf.length < 16) return null;
  const m = MAGIC.find(([, t]) => t(buf));
  return m ? `${sha(buf).slice(0, 20)}.${m[0]}` : null;
}
