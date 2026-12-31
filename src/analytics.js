import { all, get, run, setting } from './db.js';
import { sha, dayOf, lastDays, DAY } from './util.js';
import { SITE_URL } from './config.js';

const siteHost = new URL(SITE_URL).hostname.replace(/^www\./, '');

// Crawlers worth watching for AI visibility and search indexing.
const BOTS = [
  ['ChatGPT (OpenAI)', /GPTBot|OAI-SearchBot|ChatGPT-User/i], ['Claude (Anthropic)', /ClaudeBot|Claude-User|Claude-SearchBot|anthropic-ai/i],
  ['Perplexity', /PerplexityBot|Perplexity-User/i], ['Google', /Googlebot|Google-InspectionTool|GoogleOther/i], ['Bing and Copilot', /bingbot/i],
  ['Apple', /Applebot/i], ['Meta AI', /meta-externalagent|meta-externalfetcher/i], ['Amazon', /Amazonbot/i], ['Common Crawl', /CCBot/i]
];
const BOT_RE = /bot|crawl|spider|slurp|headless|lighthouse|preview|facebookexternalhit|whatsapp|curl|wget|python|axios|node-fetch|monitor|^$/i;
export const isBot = (ua) => BOT_RE.test(ua || '');
export function logBot(ua, path) {
  const b = BOTS.find(([, re]) => re.test(ua || ''));
  if (b) run('INSERT INTO bots VALUES(?,?,?,1) ON CONFLICT(day,bot,path) DO UPDATE SET n=n+1', dayOf(Date.now()), b[0], path.slice(0, 200));
}

// Anonymous and rotated daily: the raw IP address is never stored and days cannot be linked.
export const visitorId = (ip, ua, now = Date.now()) => sha(`${setting('salt')}|${dayOf(now)}|${ip}|${ua}`).slice(0, 16);

const AI = /(^|\.)(chatgpt\.com|chat\.openai\.com|perplexity\.ai|claude\.ai|gemini\.google\.com|copilot\.microsoft\.com|meta\.ai|grok\.com|deepseek\.com|you\.com|phind\.com)$/;
const SEARCH = /(^|\.)(google\.[a-z.]+|bing\.com|duckduckgo\.com|search\.yahoo\.com|ecosia\.org|yandex\.[a-z]+|search\.brave\.com|baidu\.com)$/;
const SOCIAL = /(^|\.)(instagram\.com|facebook\.com|linkedin\.com|lnkd\.in|t\.co|x\.com|twitter\.com|youtube\.com|pinterest\.[a-z.]+|reddit\.com|threads\.(net|com)|whatsapp\.com|wa\.me|quora\.com)$/;

export function classify(ref, utmSource, utmMedium) {
  let host = '';
  try { host = new URL(ref).hostname.replace(/^www\./, ''); } catch { /* no referrer */ }
  if (utmSource) {
    const s = String(utmSource).toLowerCase();
    if (AI.test(s)) return { channel: 'AI assistants', source: s };
    if (/cpc|ppc|paid|ads?$/i.test(utmMedium || '')) return { channel: 'Paid', source: s };
    return { channel: 'Campaign', source: s };
  }
  if (!host) return { channel: 'Direct', source: 'Direct' };
  if (host === siteHost || host === 'localhost') return { channel: 'Internal', source: '' };
  const channel = AI.test(host) ? 'AI assistants' : SEARCH.test(host) ? 'Search' : SOCIAL.test(host) ? 'Social' : 'Referral';
  return { channel, source: host };
}

const clip = (s, n) => String(s ?? '').replace(/[\u0000-\u001f]/g, '').slice(0, n);
const okPath = (p) => (/^\/[^?#\s]*$/.test(p) ? p.slice(0, 200) : null);

export function track(e, { ip, ua, country }) {
  const path = okPath(clip(e.p, 300));
  if (!path || path.startsWith('/admin')) return false;
  const now = Date.now();
  const v = visitorId(ip, ua, now);
  if (e.t === 'view') {
    const c = e.i ? { channel: 'Internal', source: '' } : classify(clip(e.r, 500), clip(e.us, 80), clip(e.um, 80));
    const w = Number(e.w) || 0;
    const device = w && w < 700 ? 'Mobile' : w && w < 1100 ? 'Tablet' : 'Desktop';
    run('INSERT INTO views(ts,day,path,visitor,channel,source,campaign,device,country) VALUES(?,?,?,?,?,?,?,?,?)', now, dayOf(now), path, v, c.channel, c.source, clip(e.uc, 80), device, clip(country, 2));
    return true;
  }
  if (e.t === 'click') {
    const label = clip(e.l, 80).trim();
    if (!label) return false;
    run('INSERT INTO clicks(ts,day,path,label,href,visitor) VALUES(?,?,?,?,?,?)', now, dayOf(now), path, label, clip(e.h, 200), v);
    return true;
  }
  return false;
}

export function report(days) {
  const list = lastDays(days);
  const [from, to] = [list[0], list[list.length - 1]];
  const prev = lastDays(days, Date.now() - days * DAY);
  const n = (sql, ...a) => Number(Object.values(get(sql, ...a))[0] || 0);
  const totals = (a, b) => ({
    views: n('SELECT COUNT(*) FROM views WHERE day BETWEEN ? AND ?', a, b),
    visitors: n('SELECT COUNT(DISTINCT visitor) FROM views WHERE day BETWEEN ? AND ?', a, b),
    clicks: n('SELECT COUNT(*) FROM clicks WHERE day BETWEEN ? AND ?', a, b),
    leads: n('SELECT COUNT(*) FROM leads WHERE day BETWEEN ? AND ?', a, b)
  });
  const series = (sql) => { const m = new Map(all(sql, from, to).map((r) => [r.day, r.n])); return list.map((d) => m.get(d) || 0); };
  const top = (sql) => all(sql, from, to);
  return {
    days, list, now: totals(from, to), prev: totals(prev[0], prev[prev.length - 1]),
    active: n('SELECT COUNT(DISTINCT visitor) FROM views WHERE ts>?', Date.now() - 5 * 60e3),
    visitors: series('SELECT day, COUNT(DISTINCT visitor) n FROM views WHERE day BETWEEN ? AND ? GROUP BY day'),
    views: series('SELECT day, COUNT(*) n FROM views WHERE day BETWEEN ? AND ? GROUP BY day'),
    clicksDaily: series('SELECT day, COUNT(*) n FROM clicks WHERE day BETWEEN ? AND ? GROUP BY day'),
    leadsDaily: series('SELECT day, COUNT(*) n FROM leads WHERE day BETWEEN ? AND ? GROUP BY day'),
    pages: top('SELECT path label, COUNT(*) n FROM views WHERE day BETWEEN ? AND ? GROUP BY path ORDER BY n DESC LIMIT 12'),
    channels: top("SELECT channel label, COUNT(*) n FROM views WHERE day BETWEEN ? AND ? AND channel<>'Internal' GROUP BY channel ORDER BY n DESC"),
    sources: top("SELECT source label, COUNT(*) n FROM views WHERE day BETWEEN ? AND ? AND channel NOT IN ('Internal','Direct') GROUP BY source ORDER BY n DESC LIMIT 12"),
    campaigns: top("SELECT campaign label, COUNT(*) n FROM views WHERE day BETWEEN ? AND ? AND campaign<>'' GROUP BY campaign ORDER BY n DESC LIMIT 12"),
    devices: top('SELECT device label, COUNT(DISTINCT visitor) n FROM views WHERE day BETWEEN ? AND ? GROUP BY device ORDER BY n DESC'),
    countries: top("SELECT country label, COUNT(DISTINCT visitor) n FROM views WHERE day BETWEEN ? AND ? AND country<>'' GROUP BY country ORDER BY n DESC LIMIT 12"),
    clicks: top('SELECT label, COUNT(*) n FROM clicks WHERE day BETWEEN ? AND ? GROUP BY label ORDER BY n DESC LIMIT 15'),
    clickPages: all('SELECT label, path, href, COUNT(*) n, COUNT(DISTINCT visitor) people FROM clicks WHERE day BETWEEN ? AND ? GROUP BY label,path,href ORDER BY n DESC LIMIT 100', from, to),
    leadChannels: top('SELECT channel label, COUNT(*) n FROM leads WHERE day BETWEEN ? AND ? GROUP BY channel ORDER BY n DESC'),
    bots: top('SELECT bot label, SUM(n) n FROM bots WHERE day BETWEEN ? AND ? GROUP BY bot ORDER BY n DESC'),
    botPages: all('SELECT path label, SUM(n) n FROM bots WHERE day BETWEEN ? AND ? GROUP BY path ORDER BY n DESC LIMIT 12', from, to)
  };
}
