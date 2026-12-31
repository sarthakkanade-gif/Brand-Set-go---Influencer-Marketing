import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { DATA_DIR } from './config.js';
import { seedPosts, seedProjects, seedTestimonials } from './seed.js';

fs.mkdirSync(path.join(DATA_DIR, 'uploads'), { recursive: true });
export const db = new DatabaseSync(path.join(DATA_DIR, 'site.db'));
db.exec(`
PRAGMA journal_mode=WAL; PRAGMA busy_timeout=4000; PRAGMA synchronous=NORMAL;
CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY, email TEXT UNIQUE COLLATE NOCASE, pass TEXT, created INTEGER);
CREATE TABLE IF NOT EXISTS sessions(id TEXT PRIMARY KEY, user_id INTEGER, csrf TEXT, expires INTEGER);
CREATE TABLE IF NOT EXISTS leads(id INTEGER PRIMARY KEY, ts INTEGER, day TEXT, type TEXT, name TEXT, email TEXT, phone TEXT, data TEXT,
  channel TEXT, referrer TEXT, landing TEXT, status TEXT DEFAULT 'new', notes TEXT DEFAULT '', seen INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS views(id INTEGER PRIMARY KEY, ts INTEGER, day TEXT, path TEXT, visitor TEXT, channel TEXT, source TEXT, campaign TEXT, device TEXT, country TEXT);
CREATE TABLE IF NOT EXISTS clicks(id INTEGER PRIMARY KEY, ts INTEGER, day TEXT, path TEXT, label TEXT, href TEXT, visitor TEXT);
CREATE TABLE IF NOT EXISTS bots(day TEXT, bot TEXT, path TEXT, n INTEGER, PRIMARY KEY(day,bot,path));
CREATE TABLE IF NOT EXISTS posts(id INTEGER PRIMARY KEY, slug TEXT UNIQUE, title TEXT, description TEXT, body TEXT, published INTEGER, created INTEGER, updated INTEGER);
CREATE TABLE IF NOT EXISTS projects(id INTEGER PRIMARY KEY, slug TEXT UNIQUE, title TEXT, client TEXT, service TEXT, summary TEXT, body TEXT, image TEXT, sort INTEGER, published INTEGER, updated INTEGER);
CREATE TABLE IF NOT EXISTS testimonials(id INTEGER PRIMARY KEY, quote TEXT, name TEXT, role TEXT, sort INTEGER, published INTEGER);
CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY, value TEXT);
CREATE INDEX IF NOT EXISTS i_views ON views(day); CREATE INDEX IF NOT EXISTS i_views_ts ON views(ts);
CREATE INDEX IF NOT EXISTS i_clicks ON clicks(day); CREATE INDEX IF NOT EXISTS i_leads ON leads(ts);
`);

const cache = new Map();
export const q = (sql) => { let s = cache.get(sql); if (!s) cache.set(sql, (s = db.prepare(sql))); return s; };
export const all = (sql, ...a) => q(sql).all(...a);
export const get = (sql, ...a) => q(sql).get(...a);
export const run = (sql, ...a) => q(sql).run(...a);

export const setting = (k, d = '') => get('SELECT value FROM settings WHERE key=?', k)?.value ?? d;
export const setSetting = (k, v) => run('INSERT INTO settings VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value', k, String(v));

// Seed starter content once. Anything deleted in the admin panel stays deleted.
if (!setting('seeded')) {
  const now = Date.now();
  for (const p of seedPosts) run('INSERT INTO posts(slug,title,description,body,published,created,updated) VALUES(?,?,?,?,1,?,?)', p.slug, p.title, p.description, p.body.trim(), Date.parse(p.updated), Date.parse(p.updated));
  seedProjects.forEach((p, i) => run('INSERT INTO projects(slug,title,client,service,summary,body,image,sort,published,updated) VALUES(?,?,?,?,?,?,?,?,1,?)', p.slug, p.title, p.client, p.service, p.summary, '', p.image, i, now));
  seedTestimonials.forEach((t, i) => run('INSERT INTO testimonials(quote,name,role,sort,published) VALUES(?,?,?,?,1)', t.quote, t.name, t.role || '', i));
  setSetting('seeded', '1');
}
// Secret behind the anonymous visitor hash.
if (!setting('salt')) setSetting('salt', crypto.randomBytes(32).toString('hex'));

export function prune(now = Date.now()) {
  const cut = now - 400 * 86400e3;
  run('DELETE FROM views WHERE ts<?', cut);
  run('DELETE FROM clicks WHERE ts<?', cut);
  run('DELETE FROM sessions WHERE expires<?', now);
}
