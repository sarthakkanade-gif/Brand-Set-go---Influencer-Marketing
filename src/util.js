import crypto from 'node:crypto';

const ENT = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ENT[c]);

export const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
export const token = (n = 32) => crypto.randomBytes(n).toString('base64url');
export const safeEqual = (a, b) => crypto.timingSafeEqual(Buffer.from(sha(String(a))), Buffer.from(sha(String(b))));

// Dates are bucketed and shown in Indian time wherever the server runs.
const IST = 5.5 * 3600e3;
export const DAY = 86400e3;
export const dayOf = (ts) => new Date(ts + IST).toISOString().slice(0, 10);
export const lastDays = (n, now = Date.now()) => Array.from({ length: n }, (_, i) => dayOf(now - (n - 1 - i) * DAY));
export const fmtDate = (ts) => new Date(ts).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric' });
export const fmtTime = (ts) => new Date(ts).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });

export const slugify = (s) => String(s).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);
export const safeUrl = (u) => (/^(https?:\/\/|mailto:|tel:|\/(?!\/)|#)/i.test(String(u).trim()) ? String(u).trim() : '#');

// Small Markdown renderer. Input is escaped first, so posts can never inject HTML.
export function markdown(src) {
  const inline = (t) => esc(t)
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, a, u) => `<a href="${safeUrl(u)}"${/^https?:/i.test(u) ? ' rel="noopener"' : ''}>${a}</a>`)
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>');
  const cells = (l) => l.replace(/^\s*\||\|\s*$/g, '').split('|').map((c) => inline(c.trim()));
  const special = /^(#{2,4}\s|[-*]\s|\d+\.\s|>\s|\|)/;
  const lines = String(src || '').replace(/\r/g, '').split('\n');
  const out = [];
  let i = 0;
  const take = (re) => { const a = []; while (i < lines.length && re.test(lines[i])) a.push(lines[i++]); return a; };
  while (i < lines.length) {
    const l = lines[i];
    let m;
    if (!l.trim()) { i++; continue; }
    if ((m = l.match(/^(#{2,4})\s+(.*)/))) {
      out.push(`<h${m[1].length} id="${slugify(m[2])}">${inline(m[2])}</h${m[1].length}>`); i++;
    } else if (/^[-*]\s/.test(l)) {
      out.push(`<ul>${take(/^[-*]\s/).map((x) => `<li>${inline(x.slice(2))}</li>`).join('')}</ul>`);
    } else if (/^\d+\.\s/.test(l)) {
      out.push(`<ol>${take(/^\d+\.\s/).map((x) => `<li>${inline(x.replace(/^\d+\.\s/, ''))}</li>`).join('')}</ol>`);
    } else if (/^>\s/.test(l)) {
      out.push(`<blockquote><p>${take(/^>\s/).map((x) => inline(x.slice(2))).join(' ')}</p></blockquote>`);
    } else if (/^\|/.test(l)) {
      const rows = take(/^\|/).filter((r) => !/^\|[\s:|-]+$/.test(r)).map(cells);
      out.push(`<div class="tbl" tabindex="0"><table><thead><tr>${rows[0].map((c) => `<th scope="col">${c}</th>`).join('')}</tr></thead><tbody>${rows.slice(1).map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`);
    } else {
      const p = [lines[i++]];
      while (i < lines.length && lines[i].trim() && !special.test(lines[i])) p.push(lines[i++]);
      out.push(`<p>${inline(p.join(' '))}</p>`);
    }
  }
  return out.join('\n');
}

// Fixed-window limiter held in memory. Enough for a single-process site.
export function limiter(max, windowMs) {
  const hits = new Map();
  return (key) => {
    const now = Date.now();
    if (hits.size > 20000) for (const [k, v] of hits) if (v.until < now) hits.delete(k);
    let h = hits.get(key);
    if (!h || h.until < now) hits.set(key, (h = { n: 0, until: now + windowMs }));
    return ++h.n <= max;
  };
}
