// ---------- Mascot: placeholder character. Replace the SVG below with your real mascot artwork. ----------
const mascot = () => `<span class="mw"><img class="mc" src="${IMG.mascot}" alt="Brand Set Go mascot, a cat in a black hoodie" width="425" height="640"></span>`;
document.getElementById('gm').innerHTML = mascot();

// mascot tilts toward the cursor
addEventListener('pointermove',e=>document.documentElement.style.setProperty('--tilt',((e.clientX/innerWidth-.5)*10).toFixed(1)+'deg'));

// ---------- Content (sample copy and placeholder projects: replace with real work) ----------
const services = [
['Social media management','c3','We plan, create and manage your social media so your brand stays active and connects with people.',
 [['Starter','₹5,999 / month',['15 posts and 15 stories','Posting every other day','Basic comment and DM replies']],
  ['Growth','₹9,999 / month',['30 posts or reels','10 barter collaborations','Content calendar and monthly insights']],
  ['Professional','₹14,999 / month',['Up to 30 premium posts or reels','15 stories and 15 barter collaborations','Monthly strategy and analytics report']],
  ['Premium Brand Partner','₹29,999 / month',['Up to 30 premium posts or reels, 30 stories','Up to 25 barter collaborations','Campaign planning and a dedicated account coordinator']]],
 'Pay a 40% advance before we start. The other 60% is due in the agreed monthly billing cycle. Then share your photos, videos, logos, brand information and account access, and we begin.'],
['Influencer marketing','c1','We connect your brand with creators who fit your audience, to build awareness and real connections.',
 [['Nano influencers','₹999 / influencer',['About 1K to 10K followers','Local awareness and community engagement','Affordable creator campaigns']],
  ['Micro influencers','₹2,499 / influencer',['About 10K to 100K followers','Targeted campaigns and product promotions','Authentic creator partnerships']],
  ['Macro and large creators','Custom price',['About 100K to 1M+ followers','Price depends on profile, audience, engagement, platform and deliverables']]],
 'We cover beauty and lifestyle, product and app reviews, technology, movies and entertainment, bookstagram, fashion, food, travel, education, gaming, parenting and more. The final price depends on your needs, deliverables, audience, engagement and creator availability.'],
['Design, branding and video','c4','Ideas into visuals, creativity into identity. We design and make videos for businesses, startups, authors and publishers.',
 [['Graphic design','From ₹499',['Social creatives, posters and banners','Ads, festival and product creatives']],
  ['Logo design','From ₹499',['Basic logo and brand identity ideas','Letterhead design']],
  ['Brochure design','From ₹999',['Trifold, product and company brochures','Catalogues and corporate presentations']],
  ['Standee design','From ₹1,999',['Events, exhibitions and retail stores']],
  ['AI video production','From ₹888 short, ₹2,499 long (up to 2 min)',['Concept, script help and AI scenes','Voiceovers, editing and delivery']],
  ['Video creation','From ₹999',['Promo videos, reels and brand intros','Short-form video editing']],
  ['Book design','From ₹4,999',['Cover, interior layout and typography','Print-ready PDF and digital formatting']],
  ['Banners and more','Custom quote',['Website, ad and event banners','Digital campaign creatives']]],
 'Brochure prices depend on page count and complexity. Bigger identity systems and extra stationery are quoted separately. Book printing and publishing costs are not included unless agreed.'],
['App testing and UX','c2','We help app makers see how real people use their apps before launch, with bug reports and simple UX feedback. This is basic functional and usability testing, not a security audit.',
 [['Pre-launch testing','₹2,999',['Real-user interaction and basic checks','Feedback report']],
  ['Testing and bug reporting','₹9,999',['10 people test your app','Documented bug reports and testing report']],
  ['UX enhancement','₹4,999',['Usability and navigation feedback','Improvement suggestions and UX report']],
  ['Advanced UX research','₹6,999',['Talks with 5 users','Expectations, pain points and research report']],
  ['App testing + UX','₹14,999',['10 real-user testers and bug reporting','Talks with 5 users, testing and UX report']]],
 '']
];
const steps=[['Understand','We learn about your business, goals and needs.'],['Strategise','We make a clear plan for the work.'],['Create','Our team builds the content, designs or solutions.'],['Execute','We deliver and manage the agreed services.'],['Optimise','We review feedback and results, then improve.']];
const extra=['Ad budgets','Paid influencer and creator fees','Barter products and shipping, unless agreed','Photoshoots, models and studio','Printing and publishing for books, unless agreed','Advanced brand identity and extra stationery','Taxes'];
const know=['All prices are in Indian Rupees (₹).','"Starting at" means the price starts there. Your final quote depends on the work.','Social media plans are billed monthly.','Collaboration numbers mean outreach, not guaranteed posts.','We cannot promise followers, reach, sales or app downloads.','App testing is not a security audit unless agreed.','Custom quotes are available for bigger projects.'];
const projects = [
  ['Sumo Didi movie campaign','Influencer','Sumo Didi (a Hindi ZEE5 Original)','#151515','An influencer marketing campaign for the Hindi ZEE5 Original, Sumo Didi.','Details shared on request','sumodidi'],
  ['Mini Films','Influencer','Mini Films','#fff','One of our selected influencer marketing projects.','Details shared on request','minifilms']
];
const cats = ['All', ...new Set(projects.map(p => p[1]))];
const reviews = [
  ['Sample review: replace with a real client testimonial.','Client name, Brand'],
  ['Sample review: replace with a real client testimonial.','Client name, Brand'],
  ['Sample review: replace with a real client testimonial.','Client name, Brand']
];
const strengths = [['Run by youth','A young team with fresh ideas.'],['Trusted by 10+ brands','Many industries, one team.'],['Many services, one place','Social, influencers, design, video, books, apps.'],['Creative-first','Ideas, originality, clear communication.'],['Flexible packages','Plans that fit your needs.'],['We get it done','Creative ideas turned into real work.'],['Startup-friendly','We understand growing businesses.']];
const say = {home:'Hi! I\'m your guide. Want to see our work?',services:'Pick a service and tap Enquire.',portfolio:'Tap any project to peek inside.',why:'Six reasons brands pick us.',clients:'Brands we\'ve worked with.',careers:'Join the team. Interns welcome!',contact:'Tell us about your project.'};

// ---------- Views ----------
const cta = (t='Contact us', h='#/contact') => `<a class="btn" href="${h}">${t}</a>`;
const reviewCards = () => `<div class="row">${reviews.map((r,i)=>`<blockquote class="card c${(i%4)+1}"><p>${r[0]}</p><footer>${r[1]}</footer></blockquote>`).join('')}</div>`;
const views = {
home: () => `
<section class="hero"><div><h1>Your brand, set to go.</h1><p>Brand Set Go is a youth-driven creative agency and media company. We help businesses grow online with social media, influencers, design, videos, books and app testing.</p><p><b>Run by youth. Driven by young minds. Trusted by 10+ brands.</b></p>${cta('Work with us')} <a class="btn alt" href="#/services">See plans and prices</a></div><div class="art">${mascot()}</div></section><div class="mq" aria-hidden="true"><div>${'SOCIAL MEDIA ✺ INFLUENCERS ✺ DESIGN ✺ AI VIDEO ✺ BOOK DESIGN ✺ APP TESTING ✺ '.repeat(4)}</div></div>
<section class="section"><h2>What we do</h2><div class="row">${services.map(s=>`<a class="card ${s[1]}" href="#/services" style="text-decoration:none"><h3>${s[0]}</h3><p>${s[2]}</p></a>`).join('')}</div></section>
<section class="section"><h2>Why choose Brand Set Go?</h2><p>Young energy, fresh ideas, professional work. <a href="#/why"><b>See all seven reasons</b></a>.</p></section>
<section class="section"><h2>Our five-step process</h2>${stepRow()}</section>
<section class="section"><h2>Trusted by 10+ brands</h2>${logos()}</section>
<section class="section"><h2>What clients say</h2>${reviewCards()}</section>
<section class="section"><h2>Let's build something great together.</h2>${cta('Contact us')}</section>`,
services: () => `<h1>Services and prices</h1><p style="margin-top:1rem">Starting prices in Indian Rupees. Custom quotes are available for bigger or special projects.</p>${services.map((s,i)=>`<section class="section"><h2>${String(i+1).padStart(2,'0')}. ${s[0]}</h2><p>${s[2]}</p><div class="row">${s[3].map(k=>`<div class="card ${s[1]}"><h3>${k[0]}</h3><div class="price">${k[1]}</div><ul>${k[2].map(l=>`<li>${l}</li>`).join('')}</ul></div>`).join('')}</div>${s[4]?`<p class="note" style="max-width:70ch">${s[4]}</p>`:''}<p style="margin-top:1rem"><a class="btn" href="#/contact" onclick="pick='${s[0]}';tab='client'">Enquire about ${s[0].toLowerCase()}</a></p></section>`).join('')}
<section class="section"><div class="row"><div class="card c1"><h3>Costs extra</h3><ul>${extra.map(l=>`<li>${l}</li>`).join('')}</ul></div><div class="card"><h3>Good to know</h3><ul>${know.map(l=>`<li>${l}</li>`).join('')}</ul></div></div></section>`,
portfolio: () => `<h1>Portfolio</h1><p style="margin-top:1rem">A few of our selected projects. Filter by service.</p><div class="chips" role="group" aria-label="Filter projects">${cats.map(c=>`<button class="chip" aria-pressed="${c===filter}" onclick="filter='${c}';render()">${c}</button>`).join('')}</div><div class="row">${projects.map((p,i)=>({p,i})).filter(o=>filter==='All'||o.p[1]===filter).map(o=>`<button class="card proj" onclick="openProj(${o.i})"><div class="thumb" style="background:${o.p[3]}"><img src="${IMG[o.p[6]]}" alt="${o.p[2]} logo"></div><div class="t"><small>${o.p[1]}</small><h3>${o.p[0]}</h3></div></button>`).join('')}</div><p class="note">More projects will be added here by our team. Want to see work for your industry? <a href="#/contact">Ask us</a>.</p>`,
why: () => `<h1>Why choose Brand Set Go?</h1><p style="margin-top:1rem"><b>Creative minds. Professional execution.</b></p><div class="row" style="margin-top:2rem">${strengths.map((s,i)=>`<div class="card c${(i%4)+1}"><h3>${s[0]}</h3><p>${s[1]}</p></div>`).join('')}</div><section class="section"><h2>How we work</h2>${stepRow()}</section><section class="section">${cta('Start a project')}</section>`,
clients: () => `<h1>Our clients</h1><p style="margin:1rem 0 2rem">From new startups to established businesses, we've worked with brands across many industries.</p>${logos()}<div class="section"><h2>Client reviews</h2>${reviewCards()}</div>`,
careers: () => `<h1>Careers</h1><p style="margin:1rem 0 2rem">We are run by youth and driven by young minds. We take interns across design, video, social and creator outreach.</p>${form('career')}`,
contact: () => `<h1>Contact us</h1><p style="margin:1rem 0"><b>Sarthak Kanade</b>, Founder<br><a href="mailto:sarthak@brandsetgo.in">sarthak@brandsetgo.in</a><br><a href="https://wa.me/917498462814">+91 74984 62814 (call or WhatsApp)</a><br><a href="https://instagram.com/brandset.go">Instagram @brandset.go</a></p><div class="chips" role="group"><button class="chip" aria-pressed="${tab==='client'}" onclick="tab='client';render()">I'm a brand</button><button class="chip" aria-pressed="${tab==='infl'}" onclick="tab='infl';render()">I'm an influencer</button></div>${form(tab)}`
};
function stepRow(){return `<div class="row">${steps.map((t,i)=>`<div class="card"><div class="price">${i+1}</div><h3>${t[0]}</h3><p>${t[1]}</p></div>`).join('')}</div>`}
function logos(){const L=[['nestling','Nestling Dreams'],['beorganic','Be Organic'],['nivana','Nivana Jewellery and Accessories'],['recex','Recex Recruitment Exchange'],['sumodidi','Sumo Didi, a ZEE5 Original'],['minifilms','Mini Films'],['city','City Professionals'],['hknc','HKNC India Chartered Accountants'],['mythomagic','MythoMagic'],['aars','aars'],['naturesactiv','Natures Activ']];return `<div class="logos">${L.map(l=>`<div class="${['sumodidi','beorganic'].includes(l[0])?'dk':''}"><img src="${IMG[l[0]]}" alt="${l[1]}" loading="lazy"></div>`).join('')}</div>`}
const f = (l,t='text',req=true,name=l) => `<label>${l}${req?'':' (optional)'}<input type="${t}" name="${name}" ${req?'required':''}></label>`;
function form(k){
  const body = {
    client: f('Name')+f('Company or brand name')+f('Email','email')+f('Phone number','tel')+`<label>Service required<select name="service">${services.map(s=>`<option ${s[0]===pick?'selected':''}>${s[0]}</option>`).join('')}<option>Not sure yet</option></select></label><label>Budget range<select name="budget"><option>Under ₹10,000</option><option>₹10,000 to ₹50,000</option><option>₹50,000 to ₹2 lakh</option><option>Above ₹2 lakh</option></select></label><label>Project description<textarea name="desc" rows="4" required></textarea></label>`,
    infl: f('Full name')+f('Instagram profile link','url')+f('YouTube profile link','url',false)+f('Email address','email')+f('Contact number','tel')+f('City')+f('Content category or niche')+f('Followers','number')+f('Engagement or reach details')+`<label>Previous brand collaborations<textarea name="prev" rows="3"></textarea></label>`,
    career: f('Full name')+f('Email','email')+f('Phone','tel')+`<label>Role you want<select><option>Intern: design</option><option>Intern: video and AI</option><option>Intern: social media</option><option>Intern: creator outreach</option></select></label><label>Why Brand Set Go?<textarea rows="4" required></textarea></label>`
  }[k];
  const btn = {client:'Send enquiry',infl:'Join our creator network',career:'Apply now'}[k];
  return `<form onsubmit="send(event)">${body}<button class="btn" type="submit">${btn}</button><p class="note">Demo form: it shows a confirmation but doesn't save yet. Connect it to a database to store submissions in the admin panel.</p></form>`;
}
function send(e){e.preventDefault();e.target.outerHTML='<div class="ok" role="status">Thanks! We got your details and will reply within two working days.</div>'}
function openProj(i){const p=projects[i],d=document.getElementById('dlg');d.innerHTML=`<small><b>${p[1]}</b></small><h2>${p[0]}</h2><p><b>Client:</b> ${p[2]}</p><p>${p[4]}</p><p><b>Deliverables:</b> ${p[5]}</p><p style="margin-top:1.2rem"><button class="btn alt" onclick="dlg.close()">Close</button> <a class="btn" href="#/contact" onclick="dlg.close()">Start something similar</a></p>`;d.showModal()}

// ---------- Router ----------
let filter='All', tab='client', pick='';
function render(){
  const r = (location.hash.replace('#/','')||'home'), v = views[r]?r:'home';
  document.getElementById('app').innerHTML = views[v]();
  document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('on',a.getAttribute('href')==='#/'+v));
  document.getElementById('st').textContent = say[v];afterRender();
  document.title = (v==='home'?'':v[0].toUpperCase()+v.slice(1)+' | ')+'Brand Set Go';
}
addEventListener('hashchange',()=>{render();scrollTo(0,0)});
const tips={'What we do':'Four services. Tap one to see plans and prices.','Why choose Brand Set Go?':'Young energy, fresh ideas, professional work.','Our five-step process':'Simple process, no surprises.','Trusted by 10+ brands':'These brands trust us. You could be next!','What clients say':'Real reviews coming soon.','Client reviews':'Real reviews coming soon.','How we work':'Five steps, start to finish.',"Let's build something great together.":'Ready? Hit Contact us!'};
const tour=[['nav a[href="#/services"]','Start here: four services with real prices.'],['nav a[href="#/portfolio"]','Our work lives here.'],['nav a[href="#/why"]','Why brands pick us.'],['nav a[href="#/clients"]','The brands we have worked with.'],['nav a[href="#/careers"]','Want to join the team? Interns welcome!'],['nav a[href="#/contact"]','And this is where we say hello.']];
const quips=['Meow! I mean, hi!','Need a quote? Try the Contact page.','Psst: our prices start at just ₹499.','Run by youth. Driven by young minds.'];
let ti=0,touring=false,tipIO,rvIO;
const G=()=>document.getElementById('guide'),TB=()=>document.querySelector('.tb');
function sayTo(t){document.getElementById('st').textContent=t}
function hopG(){const g=G();g.classList.remove('hop');void g.offsetWidth;g.classList.add('hop')}
function afterRender(){
  hopG();
  if(tipIO)tipIO.disconnect();if(rvIO)rvIO.disconnect();
  if(!('IntersectionObserver' in window))return;
  tipIO=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting&&!touring){sayTo(tips[e.target.textContent.trim()]);hopG()}}),{rootMargin:'-30% 0px -55% 0px'});
  rvIO=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');rvIO.unobserve(e.target)}}),{threshold:.08});
  document.querySelectorAll('#app h2').forEach(h=>{if(tips[h.textContent.trim()])tipIO.observe(h)});
  document.querySelectorAll('#app .card,#app .logos div,#app .mq').forEach(el=>{el.classList.add('rv');rvIO.observe(el)});
}
function startTour(){touring=true;ti=0;const g=G(),b=g.getBoundingClientRect();g.classList.add('tour');g.style.cssText=`left:${b.left}px;top:${b.top}px;right:auto;bottom:auto`;void g.offsetWidth;TB().onclick=tourNext;tourStep()}
function tourStep(){const t=tour[ti],el=document.querySelector(t[0]),g=G();document.querySelectorAll('nav a').forEach(a=>a.classList.remove('pulse'));if(!el)return tourNext();scrollTo({top:0,behavior:'smooth'});el.classList.add('pulse');const r=el.getBoundingClientRect();g.style.left=Math.max(8,Math.min(innerWidth-320,r.left-30))+'px';g.style.top=(r.bottom+10)+'px';hopG();sayTo(t[1]);TB().textContent=ti<tour.length-1?'Next':'Done'}
function tourNext(){ti++;ti>=tour.length?endTour():tourStep()}
function endTour(){touring=false;const g=G();document.querySelectorAll('nav a').forEach(a=>a.classList.remove('pulse'));g.style.left=(innerWidth-g.offsetWidth-14)+'px';g.style.top=(innerHeight-g.offsetHeight-10)+'px';sayTo('That was the tour! Click me any time.');TB().textContent='Show me around';TB().onclick=startTour;setTimeout(()=>{g.classList.remove('tour');g.style.cssText=''},950)}
document.querySelector('#guide .mw').addEventListener('click',()=>{if(touring)return;const g=G();sayTo(quips[Math.floor(Math.random()*quips.length)]);g.classList.add('talk');hopG();setTimeout(()=>g.classList.remove('talk'),3500)});
document.getElementById('fl').src=IMG.bsg;document.getElementById('hl').src=IMG.bsg;document.head.insertAdjacentHTML('beforeend','<link rel="icon" href="'+IMG.mascot+'">');render();
