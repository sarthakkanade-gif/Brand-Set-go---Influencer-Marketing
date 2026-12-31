import { all, get } from './db.js';
import { esc, markdown, fmtDate } from './util.js';
import { page, crumbs, crumbSchema, faqSchema, faqList, abs, ORG } from './layout.js';
import { company, contact, digits, clients, services, svc, inr, priceOf, fill, metaFor, steps, reasons, extras, faqs, roles, forms } from './content.js';
import { SITE_URL, STATIC, SHEET_URL, GA_ID } from './config.js';

const posts = (n = 100) => all('SELECT * FROM posts WHERE published=1 ORDER BY created DESC, id LIMIT ?', n);
const projects = () => all('SELECT * FROM projects WHERE published=1 ORDER BY sort, id');
const testimonials = () => all('SELECT * FROM testimonials WHERE published=1 ORDER BY sort, id');
const filled = (s) => s.faq.map(([q, a]) => [q, fill(a, s)]);

const logo = ([f, n, w, h]) => `<li class="l-${f}"><img src="/img/${f}.webp" alt="${esc(n)}" width="${w}" height="${h}" loading="lazy"></li>`;
const logos = () => `<ul class="logos">${clients.map(logo).join('')}</ul>`;
const logoStrip = () => `<div class="strip"><ul class="run">${clients.map(logo).join('')}</ul><ul class="run" aria-hidden="true">${clients.map(logo).join('').replace(/alt="[^"]*"/g, 'alt=""')}</ul></div>`;
// Large moving title. Screen readers and search engines get one normal heading.
const bigTitle = (t, tag = 'h2') => `<${tag} class="sr">${t}</${tag}><div class="big" aria-hidden="true"><div class="run">${`<span>${t}</span>`.repeat(5)}</div><div class="run">${`<span>${t}</span>`.repeat(5)}</div></div>`;
const serviceRows = () => `<ul class="grid">${services.map((s) => `<li><a href="/services/${s.slug}" data-track="Service: ${s.name}"><h3>${s.name}</h3><p>${s.short}</p><span class="from">from <b>${inr(priceOf(s))}</b> ${s.unit}</span></a></li>`).join('')}</ul>`;
const stepList = () => `<ol class="line">${steps.map(([t, d], i) => `<li><span class="n">${i + 1}</span><h3>${t}</h3><p>${d}</p></li>`).join('')}</ol>`;
const wall = () => {
  const card = (x) => (x.image ? `<div class="w pic"><img src="${esc(x.image)}" alt="" loading="lazy"></div>` : `<div class="w"><b>${x.name}</b><p>${x.short}</p></div>`);
  const pics = clients.filter(([f]) => ['sumodidi', 'nestling', 'mythomagic', 'nivana', 'minifilms', 'beorganic'].includes(f)).map(([f]) => ({ image: `/img/${f}.webp` }));
  const mix = services.flatMap((s, i) => [s, pics[i]]);
  const row = (l) => `<div class="run">${l.map(card).join('')}</div>`;
  const back = [...mix.slice(5), ...mix.slice(0, 5)];
  return `<div class="wall" aria-hidden="true"><div>${row(mix)}${row(mix)}</div><div class="rev">${row(back)}${row(back)}</div></div>`;
};
const stack = () => `<div class="stack">${services.map((s, i) => `<article class="k${i + 1}" style="--i:${i}"><h3><a href="/services/${s.slug}" data-track="Service: ${s.name}">${s.name}</a></h3><p>${s.includes.slice(0, 4).map(([t]) => t).join(', ')}.</p><p>${s.short}</p></article>`).join('')}</div>`;
const prices = () => `<div class="prices">${[['influencer-marketing', 'Start with one'], ['social-media-management', 'Every month'], ['ai-video-production', 'Quick to try']].map(([slug, tag], i) => { const s = svc(slug); return `<article class="p${i + 1}"><span class="tag">${tag}</span><h3>${s.name}</h3><strong><small>from</small> ${inr(priceOf(s))}</strong><p>${s.unit}</p><ul>${s.includes.slice(0, 4).map(([t]) => `<li>${t}</li>`).join('')}</ul><a class="btn" href="/contact?service=${encodeURIComponent(s.name)}" data-track="Price card: ${s.name}">Get a quote</a></article>`; }).join('')}</div>`;
const cta = (h = 'Ready when you are.', p = 'Tell us what you are working on. We reply within two working days.') => `<section class="wrap go"><div><h2>${h}</h2><p>${p}</p></div><div class="ask"><h3>Start with a quick message</h3><a class="btn" href="/contact" data-track="Footer band: Get a quote">Get a quote</a><a class="link" href="https://wa.me/${digits(contact().phone)}" data-track="Footer band: WhatsApp">or message us on WhatsApp</a></div></section>`;
const quotes = () => { const t = testimonials(); return t.length ? `<section class="wrap sec"><h2>What clients say</h2><div class="quotes">${t.map((x) => `<figure><blockquote><p>${esc(x.quote)}</p></blockquote><figcaption><b>${esc(x.name)}</b>${x.role ? `<br>${esc(x.role)}` : ''}</figcaption></figure>`).join('')}</div></section>` : ''; };
const projectCards = (list) => `<div class="work">${list.map((p) => { const inner = `<div class="shot">${p.image ? `<img src="${esc(p.image)}" alt="${esc(p.title)}" loading="lazy">` : `<span>${esc(p.title)}</span>`}</div><div class="cap"><h3>${esc(p.title)}</h3><p>${esc(p.summary)}</p><small>${esc(svc(p.service)?.name || '')}</small></div>`; return p.body ? `<a class="job" href="/work/${p.slug}" data-track="Project: ${esc(p.title)}">${inner}</a>` : `<article class="job">${inner}</article>`; }).join('')}</div>`;
const postList = (list) => `<ul class="posts">${list.map((p) => `<li><a href="/guides/${p.slug}"><h3>${esc(p.title)}</h3><p>${esc(p.description)}</p></a></li>`).join('')}</ul>`;
const head = (c, h1, intro) => `<section class="head"><div class="wrap">${crumbs(c)}<h1>${h1}</h1><p class="lead">${intro}</p></div></section>`;

export function home() {
  const qa = [faqs()[1][1][0], faqs()[2][1][0], faqs()[2][1][1], faqs()[0][1][1]];
  return page({
    path: '/', cls: 'home', title: 'Brand Set Go | Influencer Marketing & Creative Agency in India',
    description: 'Youth-driven creative agency in India for influencer marketing, social media management, design, AI video, book design and app testing. Clear starting prices.',
    schema: [faqSchema(qa)],
    body: `
<section class="hero"><div class="wrap">
  <p class="pill"><i></i>Creative agency in India</p>
  <h1>Your brand, <span class="wave">set to go.<svg viewBox="0 0 320 14" preserveAspectRatio="none" aria-hidden="true"><path d="M2 7q10-10 20 0t20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 16 0"/></svg></span></h1>
  <p class="lead">Brand Set Go is a youth-driven creative agency. We run influencer marketing, manage social media, and make the design and video that go with them.</p>
  <div class="acts"><a class="btn" href="/contact" data-track="Hero: Get a quote">Get a quote</a><a class="btn quiet" href="/services" data-track="Hero: See services">See services</a></div>
  <div class="stage"><span class="chip c1">Creators</span><span class="chip c2">Reels</span><span class="chip c3">AI video</span><span class="chip c4">Design</span><span class="chip c5">Books</span><span class="chip c6">Apps</span>
  <button class="cat" type="button" aria-label="Say hello to our mascot" data-track="Hero mascot"><img src="/img/mascot.webp" alt="" width="425" height="640" fetchpriority="high"></button></div>
</div></section>
<section class="clients"><h2 class="small">10+ brands have worked with us</h2>${logoStrip()}</section>
${wall()}
<section>${bigTitle('Work')}<div class="wrap sec">${projectCards(projects().slice(0, 4))}<p class="mid"><a class="btn" href="/work" data-track="Home: See all work">See all work</a></p></div></section>
<section class="waves">${bigTitle('Process')}<div class="wrap sec">${stepList()}</div></section>
<section class="wrap sec what"><div><h2>Here is what we do</h2><p>Six services, one young team. Start with one or combine them.</p></div>${stack()}</section>
<section>${bigTitle('Pricing')}<div class="wrap sec">${prices()}<p class="mid"><a class="link" href="/services">See starting prices for all six services</a></p></div></section>
${quotes()}
<section class="wrap creator"><div><h2>Make content? Work with us.</h2><p>Join our creator network and hear from us when a campaign fits your audience. Nano creators are welcome.</p></div><a class="btn" href="/creators" data-track="Home: Join as a creator">Join as a creator</a></section>
<section class="wrap sec"><h2>Useful before you spend</h2>${postList(posts(4))}</section>
<section class="wrap sec ask2"><div><h2>Frequently asked <em>questions</em></h2><p>Prices, promises and how we work.</p><a class="link" href="/faq">Read all questions</a></div>${faqList(qa)}</section>
${cta()}`
  });
}

export function servicesPage() {
  const c = [['Services', '/services']];
  return page({
    path: '/services', title: 'Services and Starting Prices', description: 'Influencer marketing, social media management, design, AI video, book design and app testing for Indian brands. See what each service includes and where prices start.',
    schema: [crumbSchema(c), { '@type': 'ItemList', name: 'Brand Set Go services', itemListElement: services.map((s, i) => ({ '@type': 'ListItem', position: i + 1, name: s.name, url: abs(`/services/${s.slug}`) })) }],
    body: `${head(c, 'Services and starting prices', 'Six services for brands across India. Open one to see what it includes, who it suits and the questions people ask.')}
<section class="wrap sec first">${serviceRows()}</section>
<section class="wrap sec cols2"><div><h2>What costs extra</h2><ul class="ticks">${extras.map((x) => `<li>${x}</li>`).join('')}</ul></div><div><h2>Good to know</h2><ul class="ticks"><li>All prices are in Indian Rupees.</li><li>Your final quote depends on scope, and you see it before work starts.</li><li>Social media plans are billed monthly.</li><li>Collaboration numbers mean outreach, not guaranteed posts.</li><li>We cannot promise followers, reach, sales or downloads.</li></ul></div></section>${cta('Not sure what you need?', 'Describe the problem and we will suggest the simplest way to solve it.')}`
  });
}

export function servicePage(slug) {
  const s = svc(slug);
  if (!s) return null;
  const c = [['Services', '/services'], [s.name, `/services/${slug}`]];
  const faq = filled(s);
  const work = projects().filter((p) => p.service === slug);
  return page({
    path: `/services/${slug}`, title: s.title, description: metaFor(s),
    schema: [crumbSchema(c), faqSchema(faq), {
      '@type': 'Service', '@id': `${abs(`/services/${slug}`)}#service`, name: s.name, serviceType: s.name, description: fill(s.answer, s), url: abs(`/services/${slug}`), provider: { '@id': ORG }, areaServed: { '@type': 'Country', name: 'India' },
      offers: { '@type': 'Offer', priceCurrency: 'INR', priceSpecification: { '@type': 'PriceSpecification', minPrice: priceOf(s), priceCurrency: 'INR' }, url: abs(`/services/${slug}`) }
    }],
    body: `${head(c, s.h1, esc(fill(s.answer, s)))}
<section class="wrap sec first aside"><div><h2>${s.includesTitle}</h2><dl class="inc">${s.includes.map(([t, d]) => `<div><dt>${t}</dt><dd>${d}</dd></div>`).join('')}</dl></div>
<aside class="pricebox"><p>Starts from</p><strong>${inr(priceOf(s))}</strong><p>${s.unit}</p><a class="btn" href="/contact?service=${encodeURIComponent(s.name)}" data-track="Service quote: ${s.name}">Get a quote</a><small>Tell us the scope and we will send the options that fit.</small></aside></section>
${s.table ? `<section class="wrap sec"><h2>${s.table.title}</h2><div class="tbl" tabindex="0"><table><thead><tr>${s.table.head.map((h) => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${s.table.rows.map((r) => `<tr><th scope="row">${r[0]}</th>${r.slice(1).map((d) => `<td>${d}</td>`).join('')}</tr>`).join('')}</tbody></table></div></section>` : ''}
<section class="wrap sec narrow"><h2>Who it suits</h2><p class="lead">${s.fit}</p></section>
${work.length ? `<section><div class="wrap sec"><h2>${s.name} projects</h2>${projectCards(work)}</div></section>` : ''}
<section class="wrap sec"><h2>How it works</h2>${stepList()}</section>
<section class="wrap sec narrow"><h2>Common questions</h2>${faqList(faq)}</section>
<section class="wrap sec"><h2>Other services</h2><ul class="pills">${services.filter((x) => x !== s).map((x) => `<li><a href="/services/${x.slug}">${x.name}</a></li>`).join('')}</ul></section>${cta()}`
  });
}

export function workPage() {
  const c = [['Work', '/work']];
  return page({
    path: '/work', title: 'Our Work and Clients', description: 'Campaigns and clients of Brand Set Go, including influencer marketing for the Hindi ZEE5 Original Sumo Didi and Mini Films.', schema: [crumbSchema(c)],
    body: `${head(c, 'Work we can show you', 'Selected projects and the brands behind them. Want an example closer to your industry? Ask and we will share what we can.')}<section class="wrap sec first">${projectCards(projects())}</section><section class="wrap sec"><h2>Brands we have worked with</h2>${logos()}</section>${quotes()}${cta('Yours could be next.')}`
  });
}

export function projectPage(slug) {
  const p = get("SELECT * FROM projects WHERE slug=? AND published=1 AND body<>''", slug);
  if (!p) return null;
  const c = [['Work', '/work'], [p.title, `/work/${slug}`]];
  const s = svc(p.service);
  return page({
    path: `/work/${slug}`, title: `${p.title} case study`, description: p.summary, schema: [crumbSchema(c), { '@type': 'CreativeWork', name: p.title, description: p.summary, creator: { '@id': ORG }, url: abs(`/work/${slug}`), ...(p.image && { image: abs(p.image) }) }],
    body: `${head(c, esc(p.title), esc(p.summary))}<article class="wrap sec first prose">${p.image ? `<img src="${esc(p.image)}" alt="${esc(p.title)}">` : ''}<p><b>Client:</b> ${esc(p.client)}${s ? `<br><b>Service:</b> <a href="/services/${s.slug}">${s.name}</a>` : ''}</p>${markdown(p.body)}</article>${cta('Want something similar?')}`
  });
}

export function about() {
  const c = [['About', '/about']];
  return page({
    path: '/about', title: 'About Us: A Youth-Driven Creative Agency', description: 'Brand Set Go is a youth-run creative agency founded by Sarthak Kanade, working with brands across India on influencer marketing, content, design and video.',
    schema: [crumbSchema(c), { '@type': 'AboutPage', url: abs('/about'), about: { '@id': ORG } }],
    body: `${head(c, 'Young team. Grown-up work.', `Brand Set Go was founded by ${company.founder} and is run by young people who live on the platforms brands want to win. We work remotely with clients across India.`)}
<section class="wrap sec first"><h2>Why brands choose us</h2><dl class="inc two">${reasons.map(([t, d]) => `<div><dt>${t}</dt><dd>${d}</dd></div>`).join('')}</dl></section>
<section><div class="wrap sec"><h2>From brief to launch</h2>${stepList()}</div></section><section class="wrap sec"><h2>Brands we have worked with</h2>${logos()}</section>${cta('Meet us on a call.')}`
  });
}

export function guides() {
  const c = [['Guides', '/guides']];
  return page({ path: '/guides', title: 'Influencer Marketing Guides for Indian Brands', description: 'Practical guides on influencer marketing in India: costs, creator tiers, briefs and disclosure rules, written by the Brand Set Go team.', schema: [crumbSchema(c)], body: `${head(c, 'Guides', 'Straight answers about influencer marketing and content in India, written for people who have to approve the budget.')}<section class="wrap sec first">${postList(posts())}</section>${cta()}` });
}

export function guide(slug) {
  const p = get('SELECT * FROM posts WHERE slug=? AND published=1', slug);
  if (!p) return null;
  const c = [['Guides', '/guides'], [p.title, `/guides/${slug}`]];
  return page({
    path: `/guides/${slug}`, type: 'article', title: p.title, description: p.description,
    schema: [crumbSchema(c), { '@type': 'BlogPosting', headline: p.title, description: p.description, datePublished: new Date(p.created).toISOString(), dateModified: new Date(p.updated).toISOString(), author: { '@id': ORG }, publisher: { '@id': ORG }, mainEntityOfPage: abs(`/guides/${slug}`), image: abs('/img/og.png'), inLanguage: 'en-IN' }],
    body: `${head(c, esc(p.title), esc(p.description))}<article class="wrap sec first prose"><p class="by">By Brand Set Go. Updated <time datetime="${new Date(p.updated).toISOString()}">${fmtDate(p.updated)}</time></p>${markdown(p.body)}</article><section class="wrap sec"><h2>Keep reading</h2>${postList(posts().filter((x) => x.id !== p.id).slice(0, 3))}</section>${cta()}`
  });
}

export function faqPage() {
  const c = [['FAQ', '/faq']];
  const f = faqs();
  return page({ path: '/faq', title: 'Frequently Asked Questions', description: 'Answers about Brand Set Go: services, starting prices, payment terms, guarantees, and how creators can join our network.', schema: [crumbSchema(c), faqSchema(f.flatMap(([, l]) => l))], body: `${head(c, 'Frequently asked questions', 'If yours is not here, message us and a person will answer.')}${f.map(([t, l], i) => `<section class="wrap sec narrow${i ? '' : ' first'}"><h2>${t}</h2>${faqList(l)}</section>`).join('')}${cta()}` });
}

function form(kind, values = {}, errors = {}) {
  const f = forms[kind];
  const field = (x) => {
    const id = `f-${x.name}`, v = values[x.name] || '', err = errors[x.name];
    const a = `id="${id}" name="${x.name}"${x.required ? ' required' : ''}${err ? ` aria-invalid="true"` : ''}${err || x.hint ? ` aria-describedby="${id}-h"` : ''}${x.type === 'tel' ? ' pattern="[\\d\\s\\(\\)+.\\-]{8,20}" title="Enter a valid phone number"' : ''}${x.auto ? ` autocomplete="${x.auto}"` : ''}`;
    const input = x.options ? `<select ${a}><option value="">Choose one</option>${x.options.map((o) => `<option${o === v ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select>`
      : x.area ? `<textarea ${a} rows="5" maxlength="${x.max}">${esc(v)}</textarea>` : `<input ${a} type="${x.type}" maxlength="${x.max}" value="${esc(v)}">`;
    return `<div class="f${x.wide ? ' wide' : ''}"><label for="${id}">${x.label}${x.required ? '' : ' <i>(optional)</i>'}</label>${input}${err ? `<p class="err" id="${id}-h">${esc(err)}</p>` : x.hint ? `<p class="hint" id="${id}-h">${x.hint}</p>` : ''}</div>`;
  };
  return `<form class="lead-form" id="form" method="post" action="${STATIC ? esc(SHEET_URL) : `/forms/${kind}`}" data-form="${f.title}">
${Object.keys(errors).length ? `<p class="err sum wide" role="alert">${esc(errors._ || 'Please check the highlighted fields.')}</p>` : ''}
${f.fields.map(field).join('')}
<div class="trap" aria-hidden="true"><label>Leave this empty<input name="website" tabindex="-1" autocomplete="off"></label></div>
${STATIC ? `<input type="hidden" name="_form" value="${kind}"><p class="err sum wide" role="alert" id="form-error" hidden></p>` : ''}<input type="hidden" name="_channel" value="${esc(values._channel)}"><input type="hidden" name="_ref" value="${esc(values._ref)}"><input type="hidden" name="_landing" value="${esc(values._landing)}">
<div class="wide"><button class="btn" type="submit">${f.button}</button><p class="hint">We use these details only to reply to you. See our <a href="/privacy">privacy page</a>.</p></div></form>`;
}

export function contactPage(v = {}, e = {}) {
  const c = [['Contact', '/contact']], k = contact();
  return page({
    path: '/contact', title: 'Get a Quote', description: 'Contact Brand Set Go for influencer marketing, social media, design, AI video, books or app testing. Email, call or WhatsApp. Replies within two working days.', schema: [crumbSchema(c), { '@type': 'ContactPage', url: abs('/contact'), about: { '@id': ORG } }],
    body: `${head(c, 'Tell us what you’re building', 'A few lines are enough. We reply within two working days.')}<section class="wrap sec first aside"><div>${form('brand', v, e)}</div><aside class="direct"><h2>Prefer to talk?</h2><p>${company.founder}, Founder</p><ul><li><a href="https://wa.me/${digits(k.phone)}">WhatsApp</a></li><li><a href="tel:+${digits(k.phone)}">${esc(k.phone)}</a></li><li><a href="mailto:${esc(k.email)}">${esc(k.email)}</a></li><li><a href="${esc(k.instagram)}" rel="noopener">Instagram</a></li></ul><p>Are you a creator? <a href="/creators">Use the creator form</a>.</p></aside></section>`
  });
}
export function creators(v = {}, e = {}) {
  const c = [['For creators', '/creators']];
  return page({
    path: '/creators', title: 'Join Our Influencer Network in India', description: 'Creators in India: join the Brand Set Go network for paid and barter brand collaborations. Nano, micro and macro creators in every niche can apply.', schema: [crumbSchema(c)],
    body: `${head(c, 'Creators, get on our list', 'Share your profile and niche. When a paid or barter campaign fits your audience, we contact you with the brief.')}<section class="wrap sec first aside"><div>${form('creator', v, e)}</div><aside class="direct"><h2>How it works</h2><ol><li>You apply once.</li><li>We review your profile and niche.</li><li>We message you when a campaign fits.</li><li>You see the brief and terms before saying yes.</li></ol><p>We welcome creators from 1K followers. Applying does not guarantee a campaign.</p></aside></section>`
  });
}
export function careers(v = {}, e = {}) {
  const c = [['Careers', '/careers']];
  return page({
    path: '/careers', title: 'Careers and Internships', description: 'Internships at Brand Set Go in design, AI video, social media and creator outreach. Apply online to join a young creative team in India.', schema: [crumbSchema(c)],
    body: `${head(c, 'Learn by making real work', 'We take interns across design, video, social media and creator outreach. Show us something you made, even if nobody paid you for it.')}<section class="wrap sec first aside"><div><h2>Apply</h2>${form('career', v, e)}</div><aside class="direct"><h2>Where you could help</h2><dl>${roles.map(([t, d]) => `<dt>${t}</dt><dd>${d}</dd>`).join('')}</dl></aside></section>`
  });
}
export const formPages = { brand: contactPage, creator: creators, career: careers };

export function thanks(kind) {
  const m = { brand: 'We have your enquiry and will reply within two working days.', creator: 'You are on our list. We will message you when a campaign fits your audience.', career: 'We have your application. If it is a match, we will contact you.' }[kind] || 'We have your message.';
  return page({ path: STATIC ? `/thank-you/${kind}` : '/thank-you', noindex: true, title: 'Thank you', description: 'Your message has been sent.', body: `<section class="head tall"><div class="wrap"><h1>Got it. Thank you.</h1><p class="lead">${m}</p><div class="acts"><a class="btn" href="/">Back to home</a><a class="link" href="/guides">Read our guides</a></div></div></section>` });
}
export const notFound = () => page({ path: '/404', noindex: true, title: 'Page not found', description: 'This page does not exist.', body: `<section class="head tall"><div class="wrap"><h1>This page wandered off.</h1><p class="lead">The link may be old or mistyped. Try one of these instead.</p><div class="acts"><a class="btn" href="/">Go to home</a><a class="link" href="/services">See services</a></div></div></section>` });

const staticPrivacy = (k) => `
## What you send us
When you submit a form we receive what you typed: your name, contact details and message. We also receive how you reached the site, such as a search engine or a campaign link. We use this to reply to you, consider your application, and understand which channels bring enquiries.

Responses are stored in our Google account, in Google Sheets and Gmail. If a form cannot be sent, we offer WhatsApp instead, and WhatsApp's own privacy terms then apply.
${GA_ID ? `
## What we measure
If you allow it, Google Analytics counts page visits and clicks using cookies, and Google processes that data for us. If you choose "No thanks", it is never loaded. You can change your mind with "Cookie choices" at the bottom of any page.
` : ''}
How you arrived is kept in your browser's session storage until you close the tab. The website is hosted by Netlify, which handles technical details such as IP addresses to deliver pages and keep them secure.

## How long we keep it
Form responses are kept until they are no longer needed or you ask us to delete them.

## Who can see it
Only the Brand Set Go team, and the providers named above that handle data for us. We do not sell personal data. If you apply as a creator, we may share your public profile and agreed details with a brand after you express interest in its campaign.

## Your choices
You can ask to see, correct or delete your details. Email [${k.email}](mailto:${k.email}).
`;

export function privacy() {
  const c = [['Privacy', '/privacy']], k = contact();
  return page({
    path: '/privacy', title: 'Privacy', description: 'What Brand Set Go collects through this website, why, how long it is kept, and how to have your details removed.', schema: [crumbSchema(c)],
    body: `${head(c, 'Privacy', 'What this website collects and why, in plain words.')}<article class="wrap sec first prose">${markdown(STATIC ? staticPrivacy(k) : `
## What you send us
When you submit a form we store what you typed: your name, contact details and message. We also store how you reached the site, such as a search engine or a campaign link. We use this to reply to you, consider your application, and understand which channels bring enquiries.

## What we measure
We count page visits and clicks on buttons and links. This is our own system. It sets no tracking cookies and shares nothing with advertisers. Your IP address is used briefly to create an anonymous code that changes every day, and to limit spam. The address itself is not saved in our database.

How you arrived is kept in your browser's session storage until you close the tab.

## How long we keep it
Visit and click records are deleted after about 13 months. Form submissions are kept until they are no longer needed or you ask us to delete them.

## Who can see it
Only the Brand Set Go team, and the hosting company that stores the data for us. We do not sell personal data. If you apply as a creator, we may share your public profile and agreed details with a brand after you express interest in its campaign.

## Your choices
You can ask to see, correct or delete your details. Email [${k.email}](mailto:${k.email}).
`)}</article>`
  });
}

const staticPaths = ['/', '/services', ...services.map((s) => `/services/${s.slug}`), '/work', '/about', '/guides', '/faq', '/creators', '/careers', '/contact', '/privacy'];
export const pagePaths = () => [...staticPaths, ...posts().map((p) => `/guides/${p.slug}`), ...projects().filter((p) => p.body).map((p) => `/work/${p.slug}`)];
export function sitemap() {
  const u = [...staticPaths.map((p) => [p]), ...posts().map((p) => [`/guides/${p.slug}`, p.updated]), ...projects().filter((p) => p.body).map((p) => [`/work/${p.slug}`, p.updated])];
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${u.map(([p, m]) => `<url><loc>${esc(abs(p))}</loc>${m ? `<lastmod>${new Date(m).toISOString().slice(0, 10)}</lastmod>` : ''}</url>`).join('\n')}\n</urlset>`;
}
export const robots = () => `# Search engines and AI assistants are welcome.\nUser-agent: *\nAllow: /\n${STATIC ? '' : 'Disallow: /admin\nDisallow: /api/\n'}Disallow: /thank-you\n\nSitemap: ${SITE_URL}/sitemap.xml\n`;
export function llms(full = false) {
  const k = contact();
  return `# Brand Set Go

> ${company.summary}

- Area served: India (remote)
- Founder: ${company.founder}
- Contact: ${k.email}, ${k.phone}
- Clients include: ${clients.map((c) => c[1]).join('; ')}

## Services

${services.map((s) => `- [${s.name}](${abs(`/services/${s.slug}`)}): ${s.short} From ${inr(priceOf(s))} ${s.unit}.`).join('\n')}

## Guides

${posts().map((p) => `- [${p.title}](${abs(`/guides/${p.slug}`)}): ${p.description}`).join('\n')}

## Company

- [About](${abs('/about')})
- [Work](${abs('/work')})
- [FAQ](${abs('/faq')})
- [For creators](${abs('/creators')})
- [Contact](${abs('/contact')})
${full ? `\n## Service details\n\n${services.map((s) => `### ${s.name}\n\n${fill(s.answer, s)}\n\n${s.includes.map(([t, d]) => `- ${t}: ${d}`).join('\n')}\n\n${filled(s).map(([a, b]) => `**${a}** ${b}`).join('\n\n')}`).join('\n\n')}\n\n## FAQ\n\n${faqs().flatMap(([, l]) => l).map(([a, b]) => `**${a}** ${b}`).join('\n\n')}\n\n## Guides in full\n\n${posts().map((p) => `### ${p.title}\n\n${p.body}`).join('\n\n')}\n` : ''}`;
}
