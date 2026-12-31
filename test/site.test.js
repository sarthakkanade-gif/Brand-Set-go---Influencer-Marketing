import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bsg-'));
const ORIGIN = 'https://www.brandsetgo.in';
const UA = { 'user-agent': 'Mozilla/5.0 (Windows NT 10.0) Chrome/130' };
let proc, base, cookie = '', csrf = '';
const get = (p, h = {}) => fetch(base + p, { redirect: 'manual', headers: { ...UA, ...h } });
const post = (p, data, h = {}) => fetch(base + p, { method: 'POST', redirect: 'manual', headers: { ...UA, ...h }, body: typeof data === 'string' ? data : new URLSearchParams(data) });
const db = () => new DatabaseSync(path.join(dir, 'site.db'));
const admin = async (p) => (await get(p, { cookie })).text();

before(async () => {
  proc = spawn(process.execPath, ['--disable-warning=ExperimentalWarning', 'server.js'], { env: { ...process.env, NODE_ENV: 'test', PORT: '0', DATA_DIR: dir, SITE_URL: ORIGIN, ADMIN_EMAIL: 'admin@test.in', ADMIN_PASSWORD: 'correct-horse-1', TRUST_PROXY: '1' } });
  base = await new Promise((ok, no) => {
    proc.stdout.on('data', (d) => { const m = /localhost:(\d+)/.exec(d); if (m) ok(`http://127.0.0.1:${m[1]}`); });
    proc.stderr.on('data', (d) => process.stderr.write(d)); proc.on('exit', () => no(new Error('server exited')));
  });
});
after(() => { proc.kill(); fs.rmSync(dir, { recursive: true, force: true }); });

test('every sitemap page has unique, complete SEO tags and valid structured data', async () => {
  const urls = [...(await (await get('/sitemap.xml')).text()).matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
  assert.ok(urls.length >= 18);
  const titles = new Set(), descs = new Set(), links = new Set();
  for (const u of urls) {
    const r = await get(u.replace(ORIGIN, '')), h = await r.text();
    assert.equal(r.status, 200, u);
    const title = /<title>(.*?)<\/title>/.exec(h)[1], desc = /name="description" content="(.*?)"/.exec(h)[1];
    assert.ok(!titles.has(title), `duplicate title ${title}`); titles.add(title);
    assert.ok(!descs.has(desc), `duplicate description ${desc}`); descs.add(desc);
    assert.ok(desc.length >= 70 && desc.length <= 190, `${u} description is ${desc.length}`);
    assert.equal(h.match(/<h1[ >]/g).length, 1, u);
    assert.ok(h.includes(`<link rel="canonical" href="${u}">`), u);
    assert.ok(!h.includes('noindex') && !/\{price\}|\{unit\}|undefined|NaN/.test(h), u);
    for (const m of h.matchAll(/ld\+json">(.*?)<\/script>/gs)) assert.ok(JSON.parse(m[1])['@graph'].length);
    for (const m of h.matchAll(/(?:href|src)="(\/[^"]*)"/g)) links.add(m[1].replace(/&#39;|&amp;/g, '&'));
  }
  for (const l of links) assert.ok([200, 303].includes((await get(l)).status), `broken link ${l}`);
});

test('removed client and full price plans do not appear', async () => {
  const t = (await Promise.all(['/', '/work', '/about', '/services', '/faq', '/llms-full.txt'].map(async (p) => (await get(p)).text()))).join('');
  assert.doesNotMatch(t, /hknc/i);
  assert.doesNotMatch(t, /9,999|14,999|29,999|2,499/);
});

test('robots, unknown pages, redirects and path traversal', async () => {
  assert.match(await (await get('/robots.txt')).text(), /Disallow: \/admin\n[\s\S]*Sitemap: https/);
  const nf = await get('/nope'); assert.equal(nf.status, 404); assert.match(await nf.text(), /noindex/);
  const s = await get('/services/'); assert.equal(s.status, 301); assert.equal(s.headers.get('location'), '/services');
  for (const p of ['/img/..%2f..%2fserver.js', '/uploads/..%2fsite.db', '/%2e%2e/package.json']) assert.equal((await get(p)).status, 404);
  const etag = (await get('/')).headers.get('etag'); assert.equal((await get('/', { 'if-none-match': etag })).status, 304);
});

const lead = { name: '<script>alert(1)</script>', company: '=HYPERLINK("x")', email: 'a@b.in', phone: '98765 43210', service: 'Influencer marketing', budget: 'Not sure yet', message: 'Hello', _ref: 'https://chatgpt.com/', _landing: '/guides' };
test('forms validate, keep typed values, ignore spam and save with their source', async () => {
  const bad = await post('/forms/brand', { ...lead, email: 'nope' }); assert.equal(bad.status, 422);
  const h = await bad.text(); assert.match(h, /email address looks incomplete/); assert.match(h, /98765 43210/); assert.ok(!h.includes('<script>alert'));
  assert.equal((await post('/forms/brand', { ...lead, website: 'spam' })).status, 303);
  assert.equal(db().prepare('SELECT COUNT(*) n FROM leads').get().n, 0);
  const ok = await post('/forms/brand', lead); assert.equal(ok.headers.get('location'), '/thank-you?for=brand');
  const l = db().prepare('SELECT * FROM leads').get(); assert.equal(l.channel, 'AI assistants'); assert.equal(l.landing, '/guides');
  assert.equal((await post('/forms/creator', { name: 'C', city: 'Pune', email: 'c@d.in', phone: '9876543210', instagram: '@c', niche: 'food', followers: '1K to 10K' })).status, 303);
  assert.equal((await post('/forms/career', { name: 'J', role: 'Design intern', email: 'c@d.in', phone: '9876543210', message: 'x' })).status, 303);
});

test('form posts are rate limited per connection', async () => {
  let last; for (let i = 0; i < 10; i++) last = await post('/forms/brand', { ...lead, name: 'flood' }, { 'x-forwarded-for': '9.9.9.9' });
  assert.equal(last.status, 429);
  db().exec("DELETE FROM leads WHERE name='flood'");
});

test('visits and clicks are counted, bots are not, and no IP is stored', async () => {
  const ev = (o, h) => post('/api/e', JSON.stringify(o), { 'x-forwarded-for': '1.2.3.4', ...h });
  await ev({ t: 'view', p: '/', r: 'https://www.google.com/', w: 390 });
  await ev({ t: 'view', p: '/services', i: 1, w: 390 });
  await ev({ t: 'click', p: '/', l: 'Hero: Get a quote', h: '/contact' });
  await ev({ t: 'view', p: '/', r: '', w: 1400 }, { 'user-agent': 'Googlebot/2.1' });
  await ev({ t: 'view', p: 'javascript:x' }); await ev('null'); assert.equal((await post('/api/e', 'not json')).status, 204);
  const v = db().prepare('SELECT * FROM views ORDER BY id').all();
  assert.equal(v.length, 2); assert.equal(v[0].channel, 'Search'); assert.equal(v[0].device, 'Mobile'); assert.equal(v[1].channel, 'Internal'); assert.equal(v[0].visitor, v[1].visitor);
  assert.ok(!JSON.stringify(v).includes('1.2.3.4'));
  assert.equal(db().prepare('SELECT COUNT(*) n FROM clicks').get().n, 1);
  await get('/', { 'user-agent': 'Mozilla/5.0 (compatible; GPTBot/1.2)' });
  assert.equal(db().prepare("SELECT n FROM bots WHERE bot LIKE 'ChatGPT%' AND path='/'").get().n, 1);
});

test('admin needs a login', async () => {
  for (const p of ['/admin', '/admin/leads', '/admin/leads.csv', '/admin/settings']) assert.equal((await get(p)).headers.get('location'), '/admin/login', p);
  assert.equal((await post('/admin/leads/1/delete', {})).headers.get('location'), '/admin/login');
  assert.equal((await post('/admin/login', { email: 'admin@test.in', password: 'wrong' })).status, 401);
  const r = await post('/admin/login', { email: 'admin@test.in', password: 'correct-horse-1' });
  assert.match(r.headers.get('set-cookie'), /HttpOnly; SameSite=Lax/); cookie = r.headers.get('set-cookie').split(';')[0];
  csrf = /data-csrf="(.*?)"/.exec(await admin('/admin'))[1];
});

test('admin shows responses safely and exports a safe CSV', async () => {
  const list = await admin('/admin/leads'); assert.match(list, /&lt;script&gt;/); assert.ok(!list.includes('<script>alert'));
  assert.match(await admin('/admin/leads?q=pune&type=creator'), /1K|food/);
  assert.match(await admin('/admin/leads?q=zzzz'), /Nothing matches/);
  assert.match(await admin('/admin/leads/1'), /AI assistants/);
  assert.match(await admin('/admin/leads.csv'), /"'=HYPERLINK\(""x""\)"/);
  assert.equal((await post('/admin/leads/1', { status: 'won' }, { cookie })).status, 403);
  assert.equal((await post('/admin/leads/1', { _csrf: csrf, status: 'won', notes: 'Call' }, { cookie })).status, 303);
  assert.equal(db().prepare('SELECT status FROM leads WHERE id=1').get().status, 'won');
  for (const p of ['/admin?days=1', '/admin?days=365', '/admin/clicks', '/admin/ai', '/admin/posts/1', '/admin/projects/1', '/admin/testimonials/new']) assert.equal((await get(p, { cookie })).status, 200, p);
});

test('content edits reach the website', async () => {
  const save = (p, d) => post(p, { _csrf: csrf, ...d }, { cookie });
  assert.ok(!(await (await get('/')).text()).includes('What clients say'));
  await save('/admin/testimonials/new', { quote: 'Lovely <b>work</b>', name: 'Asha', role: 'Founder', sort: 0, published: 1 });
  assert.match(await (await get('/')).text(), /Lovely &lt;b&gt;work/);
  assert.equal((await save('/admin/posts/new', { title: 'My Guide', description: 'd', body: '## Hi\n\n<script>x</script> [bad](javascript:alert(1))', published: 1 })).status, 303);
  const g = await (await get('/guides/my-guide')).text(); assert.match(g, /<h2 id="hi">Hi/); assert.ok(!g.includes('<script>x') && !g.includes('href="javascript'));
  assert.equal((await save('/admin/posts/new', { title: 'My Guide', description: 'd', body: 'x' })).status, 422);
  assert.equal((await get('/work/sumo-didi')).status, 404);
  const p = db().prepare('SELECT * FROM projects WHERE id=1').get();
  await save('/admin/projects/1', { ...p, body: 'Story', published: 1 }); assert.equal((await get('/work/sumo-didi')).status, 200);
  const s = await admin('/admin/settings');
  const vals = Object.fromEntries([...s.split('Change password')[0].matchAll(/<input name="(\w[\w-]*)"[^>]*value="(.*?)"/g)].map((m) => [m[1], m[2]]));
  assert.equal((await save('/admin/settings', { ...vals, 'price_influencer-marketing': 1299 })).status, 303);
  const svc = await (await get('/services/influencer-marketing')).text(); assert.match(svc, /₹1,299/); assert.ok(!svc.includes('₹999')); assert.match(svc, /"minPrice":1299/);
  assert.equal((await save('/admin/settings', { ...vals, instagram: 'javascript:x' })).status, 422);
});

test('uploads accept only real pictures', async () => {
  const up = (body) => fetch(base + '/admin/upload', { method: 'POST', headers: { cookie, 'x-csrf': csrf }, body });
  assert.equal((await up('<svg onload=alert(1)>aaaaaaaaaaaa')).status, 415);
  const r = await up(fs.readFileSync('public/img/icon-48.png')); assert.equal(r.status, 200);
  assert.equal((await get(await r.text())).headers.get('content-type'), 'image/png');
});

test('password change and logout end sessions', async () => {
  assert.equal((await post('/admin/password', { _csrf: csrf, current: 'nope', next: 'another-pass-22' }, { cookie })).status, 422);
  assert.equal((await post('/admin/password', { _csrf: csrf, current: 'correct-horse-1', next: 'another-pass-22' }, { cookie })).status, 303);
  await post('/admin/logout', { _csrf: csrf }, { cookie });
  assert.equal((await get('/admin', { cookie })).status, 303);
  assert.equal((await post('/admin/login', { email: 'admin@test.in', password: 'another-pass-22' })).status, 303);
});
