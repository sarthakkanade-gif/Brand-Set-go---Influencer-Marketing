import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';

const out = fs.mkdtempSync(path.join(os.tmpdir(), 'bsg-dist-'));
const read = (f) => fs.readFileSync(path.join(out, f), 'utf8');
before(() => execFileSync(process.execPath, ['--disable-warning=ExperimentalWarning', 'scripts/build.js'], { env: { ...process.env, OUT_DIR: out, SHEET_URL: 'https://script.google.com/macros/s/AKtest/exec', GA_ID: 'G-TEST123' }, stdio: 'pipe' }));
after(() => fs.rmSync(out, { recursive: true, force: true }));

test('every sitemap page is built with the right canonical and working links', () => {
  const urls = [...read('sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
  assert.ok(urls.length >= 18);
  const file = (p) => (p === '/' ? 'index.html' : path.extname(p) ? p.slice(1) : `${p.slice(1)}.html`);
  for (const u of urls) {
    const h = read(file(new URL(u).pathname));
    assert.ok(h.includes(`<link rel="canonical" href="${u}">`), u);
    assert.doesNotMatch(h, /\/admin|\/forms\/|hknc|undefined/i, u);
    for (const m of h.matchAll(/(?:href|src)="(\/[^"?#]*)/g)) assert.ok(fs.existsSync(path.join(out, file(m[1]))), `${u} links to ${m[1]}`);
  }
  assert.ok(!fs.existsSync(path.join(out, 'js/admin.js')));
  assert.match(read('contact.html'), /action="https:\/\/script\.google\.com\/macros\/s\/AKtest\/exec"/);
  assert.match(read('privacy.html'), /Google Analytics/);
});

test('Google Sheet script saves safely, sends an alert, and rejects bad input', () => {
  const sheets = {}, mails = [];
  const chain = () => new Proxy({}, { get: (_, k) => (k === 'build' ? () => ({}) : () => chain()) });
  const sheet = () => { const rows = []; return { rows, getLastRow: () => rows.length, setFrozenRows() {}, getRange: (r) => (typeof r === 'string' ? chain() : { setValues: (v) => { rows[r - 1] = v[0]; return chain(); } }) }; };
  const ss = { getSheetByName: (n) => sheets[n] || null, insertSheet: (n) => (sheets[n] = sheet()), getUrl: () => 'https://sheet' };
  const ctx = vm.createContext({ console: { error() {} }, SpreadsheetApp: { getActive: () => ss, flush() {}, newDataValidation: chain }, MailApp: { sendEmail: (m) => { if (ctx.failMail) throw new Error('quota'); mails.push(m); } }, LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) }, Session: { getEffectiveUser: () => ({ getEmail: () => 'me@test.in' }) }, ContentService: { MimeType: { JSON: 'json' }, createTextOutput: (t) => ({ t, setMimeType() { return this; } }) } });
  vm.runInContext(fs.readFileSync('google-sheet/Code.gs', 'utf8'), ctx);
  const send = (p) => JSON.parse(ctx.doPost({ parameter: p }).t).ok;
  const lead = { _form: 'brand', name: '=IMPORTXML("x")', company: 'C', email: 'a@b.in', phone: '+91 98765', service: 'Book design', budget: 'x', message: 'Hi', _ref: 'https://www.google.com/', _landing: '/faq' };
  assert.equal(send(lead), true);
  const [head, row] = sheets['Brand enquiries'].rows;
  assert.equal(head.length, row.length);
  assert.equal(row[2], '\'=IMPORTXML("x")'); assert.equal(row[5], "'+91 98765");
  assert.equal(row[head.indexOf('Came from')], "'google.com"); assert.equal(row[head.indexOf('First page')], "'/faq");
  assert.equal(mails[0].to, 'me@test.in'); assert.equal(mails[0].replyTo, 'a@b.in');
  assert.equal(send({ ...lead, website: 'spam' }), true); assert.equal(sheets['Brand enquiries'].rows.length, 2);
  assert.equal(send({ ...lead, _form: 'constructor' }), false); assert.equal(send({ ...lead, email: 'x' }), false);
  ctx.failMail = true; assert.equal(send({ ...lead, _form: 'creator' }), true); assert.equal(sheets.Creators.rows.length, 2);
});

test('form fields match the columns in the Google script', async () => {
  const src = fs.readFileSync('google-sheet/Code.gs', 'utf8');
  for (const [f, k] of [['contact', 'brand'], ['creators', 'creator'], ['careers', 'career']]) {
    const names = [...read(`${f}.html`).split('id="form"')[1].matchAll(/ name="([a-z]+)"/g)].map((m) => m[1]).filter((n) => n !== 'website').sort();
    const cols = JSON.parse(new RegExp(`${k}: \\{ tab: '[^']+', fields: (\\[.*?\\])`).exec(src)[1].replace(/'/g, '"')).sort();
    assert.deepEqual(names, cols);
  }
});
