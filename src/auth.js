import crypto from 'node:crypto';
import { get, run } from './db.js';
import { sha, token, limiter } from './util.js';

const TTL = 7 * 86400e3;
const N = 32768;
const scrypt = (pw, salt) => new Promise((ok, no) => crypto.scrypt(pw, salt, 64, { N, r: 8, p: 1, maxmem: 128 * 1024 * 1024 }, (e, k) => (e ? no(e) : ok(k))));

export async function hashPassword(pw) {
  const salt = crypto.randomBytes(16);
  return `${salt.toString('hex')}:${(await scrypt(pw, salt)).toString('hex')}`;
}
export async function checkPassword(pw, stored) {
  const [salt, hash] = stored.split(':');
  return crypto.timingSafeEqual(await scrypt(pw, Buffer.from(salt, 'hex')), Buffer.from(hash, 'hex'));
}

export async function ensureAdmin() {
  if (get('SELECT 1 FROM users')) return;
  const email = process.env.ADMIN_EMAIL || 'admin@brandsetgo.in';
  const generated = !process.env.ADMIN_PASSWORD;
  const pw = process.env.ADMIN_PASSWORD || token(12);
  if (pw.length < 10) throw new Error('ADMIN_PASSWORD must be at least 10 characters.');
  run('INSERT INTO users(email,pass,created) VALUES(?,?,?)', email, await hashPassword(pw), Date.now());
  console.log(`Admin account created: ${email}`);
  if (generated) console.log(`Temporary password (change it in Settings): ${pw}`);
}

export const loginAllowed = limiter(10, 15 * 60e3);
let dummy;
export async function login(email, pw) {
  const u = get('SELECT * FROM users WHERE email=?', String(email || '').trim());
  dummy ??= await hashPassword(token());
  const ok = await checkPassword(String(pw || '').slice(0, 200), u ? u.pass : dummy);
  if (!u || !ok) return null;
  const t = token();
  run('INSERT INTO sessions VALUES(?,?,?,?)', sha(t), u.id, token(), Date.now() + TTL);
  return { token: t, maxAge: TTL / 1000 };
}
export function session(t) {
  if (!t) return null;
  return get('SELECT s.id sid, s.csrf, u.* FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.id=? AND s.expires>?', sha(t), Date.now()) || null;
}
export const logout = (sid) => run('DELETE FROM sessions WHERE id=?', sid);
export async function setPassword(userId, pw, keepSid = '') {
  run('UPDATE users SET pass=? WHERE id=?', await hashPassword(pw), userId);
  run('DELETE FROM sessions WHERE user_id=? AND id<>?', userId, keepSid);
}
