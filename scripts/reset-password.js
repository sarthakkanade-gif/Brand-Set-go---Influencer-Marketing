// Usage: npm run reset-password -- you@example.com
import { get } from '../src/db.js';
import { setPassword } from '../src/auth.js';
import { token } from '../src/util.js';

const u = get('SELECT * FROM users WHERE email=?', process.argv[2] || '');
if (!u) { console.error('No admin with that email. Usage: npm run reset-password -- you@example.com'); process.exit(1); }
const pw = token(12);
await setPassword(u.id, pw);
console.log(`New password for ${u.email}: ${pw}`);
