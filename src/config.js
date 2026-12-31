import fs from 'node:fs';
import path from 'node:path';

const env = process.env;
export const SITE_URL = (env.SITE_URL || 'https://www.brandsetgo.in').replace(/\/+$/, '');
export const PORT = Number(env.PORT || 3000);
export const DATA_DIR = path.resolve(env.RAILWAY_VOLUME_MOUNT_PATH || env.DATA_DIR || './data');
export const PROD = env.NODE_ENV === 'production';

// Set by scripts/build.js, which writes the site as plain files for Netlify.
export const STATIC = env.STATIC_SITE === '1';
export const SHEET_URL = env.SHEET_URL || '';
export const GA_ID = env.GA_ID || '';

// Which header to trust for the visitor's address: '' (none), 'x-forwarded-for', or another header name.
const onRailway = Boolean(env.RAILWAY_ENVIRONMENT_ID || env.RAILWAY_PROJECT_ID);
const trust = env.TRUST_PROXY || '0';
export const IP_HEADER = onRailway ? 'x-real-ip' : trust === '0' ? '' : trust === '1' ? 'x-forwarded-for' : trust.toLowerCase();

fs.mkdirSync(DATA_DIR, { recursive: true });

// Without a volume, Railway wipes the disk on every deploy and all form responses would be lost.
if (onRailway && fs.statSync(DATA_DIR).dev === fs.statSync('/').dev) {
  console.error('No Railway volume found. Attach a volume with mount path /data to this service, then redeploy.');
  process.exit(1);
}

// Hosts mount volumes as root. Take ownership of the data folder, then give up root for good.
const uid = Number(env.RUN_AS_UID || 0);
if (uid && process.getuid?.() === 0) {
  const own = (p) => {
    const s = fs.lstatSync(p);
    if (s.isSymbolicLink()) return;
    if (s.uid !== uid) fs.chownSync(p, uid, uid);
    if (s.isDirectory()) for (const f of fs.readdirSync(p)) if (f !== 'lost+found') own(path.join(p, f));
  };
  own(DATA_DIR);
  process.setgroups([uid]);
  process.setgid(uid);
  process.setuid(uid);
}
