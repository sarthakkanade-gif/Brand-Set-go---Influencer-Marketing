import { setting } from './db.js';

export const company = {
  name: 'Brand Set Go',
  founder: 'Sarthak Kanade',
  summary: 'Brand Set Go is a youth-driven creative agency in India. It runs influencer marketing campaigns, manages social media, and makes design, AI video, books and app testing for growing brands.'
};
// Contact details can be edited in Admin > Settings.
export const contact = () => ({
  email: setting('email', 'sarthak@brandsetgo.in'),
  phone: setting('phone', '+91 74984 62814'),
  instagram: setting('instagram', 'https://instagram.com/brandset.go'),
  linkedin: setting('linkedin'), youtube: setting('youtube'), facebook: setting('facebook')
});
export const digits = (p) => p.replace(/\D/g, '');

export const clients = [
  ['nestling', 'Nestling Dreams', 560, 366], ['nivana', 'Nivana Jewellery and Accessories', 285, 282], ['sumodidi', 'Sumo Didi, a Hindi ZEE5 Original', 420, 289],
  ['naturesactiv', 'Natures Activ', 420, 151], ['minifilms', 'Mini Films', 299, 290], ['mythomagic', 'MythoMagic', 394, 300], ['beorganic', 'Be Organic', 280, 140],
  ['city', 'City Professionals', 420, 159], ['recex', 'Recex Recruitment Exchange', 349, 300], ['aars', 'aars', 395, 109]
];

export const services = [
  {
    slug: 'influencer-marketing', name: 'Influencer marketing', short: 'Creators who fit your audience, from nano to macro.',
    title: 'Influencer Marketing Agency in India', from: 999, unit: 'per nano influencer',
    description: 'Influencer marketing agency in India for nano, micro and macro creator campaigns. Creator shortlisting, briefs, coordination and reporting, from ₹999 per influencer.',
    h1: 'Influencer marketing that starts with the right creator',
    answer: 'Brand Set Go plans and runs influencer marketing campaigns across India. We shortlist creators who match your audience, agree the deliverables, brief them, check the content and report what went live. Campaigns start from {price} {unit}.',
    includesTitle: 'What a campaign includes',
    includes: [['Creator shortlist', 'Profiles picked for audience, niche and engagement, not follower count alone.'], ['Outreach and negotiation', 'We contact creators, agree deliverables and confirm rates before you commit.'], ['Creative brief', 'One clear brief with key messages, do and don’t notes, and disclosure rules.'], ['Coordination', 'Product dispatch, draft reviews, posting dates and follow-ups handled for you.'], ['Campaign report', 'Links to every live post with the reach and engagement data creators share.']],
    table: { title: 'Which creator size fits your goal?', head: ['Creator tier', 'Followers', 'Best for'], rows: [['Nano', 'About 1K to 10K', 'Local awareness, community engagement, trying influencer marketing for the first time'], ['Micro', 'About 10K to 100K', 'Targeted campaigns, product promotions, authentic partnerships'], ['Macro and large', 'About 100K to 1M+', 'Launches, films and wide awareness. Always custom priced']] },
    fit: 'Beauty and lifestyle, product and app reviews, technology, films and entertainment, bookstagram, fashion, food, travel, education, gaming and parenting.',
    faq: [['How much does influencer marketing cost in India?', 'At Brand Set Go, nano influencer campaigns start from {price} {unit}. Micro and macro creators cost more. The final price depends on audience size, engagement, platform, deliverables and usage rights.'], ['Are influencer fees and products included?', 'Your quote lists what is covered. Paid creator fees, barter products and shipping are separate unless we agree otherwise in writing.'], ['Do you guarantee reach or sales?', 'No. Nobody can honestly guarantee followers, reach or sales. We commit to the agreed deliverables, careful creator selection and clear reporting.'], ['Do you run barter collaborations?', 'Yes. We can run outreach for barter collaborations, where creators receive your product in exchange for content. The numbers we quote mean outreach, not guaranteed posts.']]
  },
  {
    slug: 'social-media-management', name: 'Social media management', short: 'Planning, posts, reels and replies that keep your brand active.',
    title: 'Social Media Management Services in India', from: 5999, unit: 'per month',
    description: 'Social media management for Indian brands: content calendar, posts, reels, stories, replies and monthly insights. Monthly plans start from ₹5,999.',
    h1: 'Social media that shows up every week, without you chasing it',
    answer: 'Brand Set Go manages social media for businesses across India. We plan the calendar, design posts and reels, publish them and reply to comments and messages. Monthly plans start from {price} {unit}.',
    includesTitle: 'What we can handle each month',
    includes: [['Content calendar', 'A month planned ahead, so you approve once instead of every day.'], ['Posts and reels', 'Up to 30 posts or reels a month, depending on the plan.'], ['Stories', 'Regular stories to keep your profile active between posts.'], ['Community replies', 'Basic comment and DM replies in your brand’s voice.'], ['Barter collaborations', 'Creator outreach added to larger plans.'], ['Monthly insights', 'What worked, what didn’t, and what we will change next.']],
    fit: 'New businesses that need consistency, founders who have run out of time, and established brands whose pages have gone quiet.',
    faq: [['How much does social media management cost?', 'Plans at Brand Set Go start from {price} {unit}. The price rises with the number of posts, reels, stories and collaborations you need.'], ['What do you need from us to start?', 'Photos, videos, logos, brand information and account access. Work begins after a 40% advance, and the remaining 60% is due in the agreed monthly billing cycle.'], ['Is ad spend included?', 'No. Ad budgets are paid separately, so you always see what goes to the platform.'], ['Can you promise a number of followers?', 'No. We can promise consistent, well-made content and honest reporting. Growth depends on your product, market and budget too.']]
  },
  {
    slug: 'design-and-branding', name: 'Design and branding', short: 'Logos, creatives, brochures and standees with one clear look.',
    title: 'Graphic Design and Branding Services in India', from: 499, unit: 'per design',
    description: 'Logo design, social media creatives, brochures, standees and banners for Indian businesses and startups. Design work starts from ₹499.',
    h1: 'Design that makes a small brand look sure of itself',
    answer: 'Brand Set Go designs logos, social creatives, brochures, standees and banners for businesses and startups in India. Design work starts from {price} {unit}, and larger brand identity systems are quoted separately.',
    includesTitle: 'What we design',
    includes: [['Social creatives', 'Posts, posters, ads, festival and product creatives.'], ['Logo and identity', 'Logo design, basic brand identity ideas and letterheads.'], ['Brochures and catalogues', 'Trifolds, product and company brochures, corporate presentations.'], ['Standees', 'Print-ready artwork for events, exhibitions and shops.'], ['Banners', 'Website, advertising and event banners.']],
    fit: 'Startups naming themselves for the first time, shops and exhibitors with a print deadline, and brands whose posts all look like different companies.',
    faq: [['How much does a logo design cost?', 'Logo and graphic design at Brand Set Go starts from {price}. Bigger identity systems and extra stationery are quoted separately.'], ['How is brochure design priced?', 'By page count and complexity. Tell us the number of pages and whether your text and photos are ready, and we will send a quote.'], ['Is printing included?', 'No. We deliver print-ready files. Printing is charged separately unless we agree to manage it.']]
  },
  {
    slug: 'ai-video-production', name: 'AI video production', short: 'Concept to final cut, without booking a studio.',
    title: 'AI Video Production Agency in India', from: 888, unit: 'per short video',
    description: 'AI video production in India: concept, script, AI scenes, voiceover and editing for ads, reels and brand films. Short AI videos start from ₹888.',
    h1: 'AI video, made by people who care how it ends up looking',
    answer: 'Brand Set Go produces AI videos, reels and promo films for brands in India. We handle concept, script help, AI scenes, voiceover, editing and delivery. Short AI videos start from {price} {unit}.',
    includesTitle: 'What we make',
    includes: [['Short AI videos', 'Quick, vertical and ready for Reels, Shorts and ads.'], ['Longer AI videos', 'Up to two minutes, with a script and voiceover.'], ['Promo videos and brand intros', 'Made from your footage, photos or product shots.'], ['Reel editing', 'Cuts, captions, music and pacing for short-form video.']],
    fit: 'Brands that need regular video but cannot run a shoot each time, and ideas that would be too costly to film.',
    faq: [['What is AI video production?', 'It is video made with AI-generated scenes instead of, or alongside, filmed footage. People still write the concept, direct the scenes, edit the cut and check quality.'], ['How much does an AI video cost?', 'Short AI videos at Brand Set Go start from {price} {unit}. Longer videos cost more, based on length, number of scenes and voiceover.'], ['Can you mix AI scenes with our own footage?', 'Yes. Share your clips, product photos and logo and we will edit them together with AI scenes.']]
  },
  {
    slug: 'book-design', name: 'Book design', short: 'Covers, interiors and print-ready files for authors.',
    title: 'Book Cover and Interior Design Services in India', from: 4999, unit: 'per book',
    description: 'Book cover design, interior layout, typography and print-ready PDFs for Indian authors and publishers. Book design starts from ₹4,999.',
    h1: 'Books people pick up, then keep reading',
    answer: 'Brand Set Go designs books for authors and publishers in India: cover, interior layout, typography, print-ready PDF and digital formatting. Book design starts from {price} {unit}.',
    includesTitle: 'What book design covers',
    includes: [['Cover design', 'Front, spine and back, sized to your printer’s template.'], ['Interior layout', 'Page grid, chapter openers, headings and page numbers.'], ['Typography', 'Typefaces and spacing chosen for comfortable reading.'], ['Print-ready PDF', 'Bleed, margins and image quality checked.'], ['Digital formatting', 'A version prepared for e-readers.']],
    fit: 'First-time authors, self-publishers, coaches and educators, and small publishing houses.',
    faq: [['How much does book design cost in India?', 'Book design at Brand Set Go starts from {price} {unit}. The final quote depends on page count, images and formats.'], ['Do you print or publish the book?', 'Printing and publishing costs are not included unless agreed. We give you files that a printer or self-publishing platform can use.'], ['What should I send you?', 'The final edited manuscript, trim size if you know it, any images, and two or three covers you like.']]
  },
  {
    slug: 'app-testing-and-ux', name: 'App testing and UX', short: 'Real people use your app before your customers do.',
    title: 'App Testing and UX Research Services in India', from: 2999, unit: 'per project',
    description: 'Real-user app testing in India: pre-launch checks, bug reports, usability feedback and user interviews. App testing starts from ₹2,999.',
    h1: 'Find the confusing bits before your users do',
    answer: 'Brand Set Go tests apps with real people before launch. You get documented bug reports and plain-language usability feedback. App testing starts from {price} {unit}. It covers functional and usability testing, not security audits.',
    includesTitle: 'What you can ask for',
    includes: [['Pre-launch check', 'Real users try the main journeys and tell you where they got stuck.'], ['Bug reporting', 'A group of testers, with every issue documented in one report.'], ['UX review', 'Usability and navigation feedback with suggested improvements.'], ['User interviews', 'Conversations about expectations and pain points, written up clearly.']],
    fit: 'Startups close to launch, founders without a testing team, and apps with sign-ups that never turn into use.',
    faq: [['How many people will test my app?', 'It depends on the package. Our bug reporting work uses a group of 10 testers, and in-depth research includes conversations with 5 users.'], ['Is this a security audit?', 'No. It is functional and usability testing. For a security audit, hire a specialist.'], ['How much does app testing cost?', 'App testing at Brand Set Go starts from {price} {unit}. More testers and user interviews raise the price.']]
  }
];

export const inr = (n) => '₹' + Number(n).toLocaleString('en-IN');
export const priceOf = (s) => Number(setting(`price_${s.slug}`, s.from)) || s.from;
export const fill = (t, s) => t.replaceAll('{price}', inr(priceOf(s))).replaceAll('{unit}', s.unit);
export const metaFor = (s) => s.description.replace(inr(s.from), inr(priceOf(s)));
export const svc = (slug) => services.find((s) => s.slug === slug);

export const steps = [
  ['Understand', 'We learn about your business, your customers and what you want to change.'],
  ['Strategise', 'You get a clear plan with scope, dates and price before any work starts.'],
  ['Create', 'Our team makes the content, designs, videos or creator shortlist. You review the drafts.'],
  ['Execute', 'Work goes live as agreed. We handle the posting, coordination and follow-ups.'],
  ['Optimise', 'We look at feedback and results, tell you plainly what happened, and improve.']
];

export const reasons = [
  ['Run by youth', 'The people making your reels and picking your creators use these platforms every day.'],
  ['One team, six services', 'Creators, content, design, video, books and app testing, without briefing six vendors.'],
  ['Clear about money', 'Starting prices are public, extras are listed upfront, and your quote is written down.'],
  ['Honest about results', 'We don’t sell guaranteed followers or sales. We commit to work we can control and report on.'],
  ['Friendly to small budgets', 'You can start with one design, one video or one influencer, then grow from there.']
];

export const extras = ['Ad budgets', 'Paid influencer and creator fees', 'Barter products and shipping, unless agreed', 'Photoshoots, models and studio hire', 'Printing and publishing, unless agreed', 'Advanced brand identity and extra stationery', 'Taxes'];

export const faqs = () => [
  ['General', [
    ['What does Brand Set Go do?', company.summary],
    ['Where is Brand Set Go based?', 'Brand Set Go works remotely with clients across India. Calls, reviews and handovers happen online, so your city does not limit what we can do.'],
    ['Who runs Brand Set Go?', `Brand Set Go was founded by ${company.founder}. It is run by a young team and has worked with 10+ brands, including Nestling Dreams, Nivana, MythoMagic and Mini Films.`],
    ['How soon will I hear back?', 'We reply to enquiries within two working days. For something urgent, WhatsApp is quickest.']
  ]],
  ['Pricing and payment', [
    ['How much do your services cost?', `Starting prices: ${services.map((s) => `${s.name.toLowerCase()} from ${inr(priceOf(s))} ${s.unit}`).join(', ')}. Your quote depends on the scope.`],
    ['Do you take an advance?', 'Yes. For social media management we take a 40% advance before starting, with the remaining 60% due in the agreed monthly billing cycle.'],
    ['What costs extra?', `${extras.join('; ')}. We tell you about any of these before work begins.`]
  ]],
  ['Working together', [
    ['Do you guarantee followers, reach or sales?', 'No. We commit to agreed deliverables, quality and reporting. Be careful with anyone who guarantees numbers they cannot control.'],
    ['Can I start small?', 'Yes. Many services work as a one-off: a logo, a short video or a handful of nano influencers.'],
    ['I am a creator. How do I join?', 'Fill in the form on our creators page with your profile links and niche. We contact you when a campaign fits your audience.']
  ]]
];

export const roles = [['Design intern', 'Social creatives, posters, logos and brochures.'], ['Video and AI intern', 'AI scenes, reels, captions and short-form edits.'], ['Social media intern', 'Calendars, captions, stories and replies.'], ['Creator outreach intern', 'Finding creators, first messages and follow-ups.']];

const text = (name, label, o = {}) => ({ name, label, type: 'text', required: true, max: 200, ...o });
export const forms = {
  brand: {
    title: 'Project enquiry', button: 'Send enquiry', path: '/contact',
    fields: [text('name', 'Your name', { auto: 'name' }), text('company', 'Company or brand', { auto: 'organization' }), text('email', 'Email', { type: 'email', auto: 'email' }), text('phone', 'Phone or WhatsApp', { type: 'tel', auto: 'tel' }),
      text('service', 'What do you need?', { options: [...services.map((s) => s.name), 'More than one service', 'Not sure yet'] }),
      text('budget', 'Budget', { options: ['Under ₹10,000', '₹10,000 to ₹50,000', '₹50,000 to ₹2 lakh', 'Above ₹2 lakh', 'Not sure yet'] }),
      text('message', 'Tell us about the project', { area: true, max: 4000, wide: true, hint: 'What are you selling, who is it for, and when do you need it?' })]
  },
  creator: {
    title: 'Creator application', button: 'Join the network', path: '/creators',
    fields: [text('name', 'Full name', { auto: 'name' }), text('city', 'City', { auto: 'address-level2' }), text('email', 'Email', { type: 'email', auto: 'email' }), text('phone', 'Phone or WhatsApp', { type: 'tel', auto: 'tel' }),
      text('instagram', 'Instagram link or handle'), text('youtube', 'YouTube link', { required: false }), text('niche', 'Your niche', { hint: 'For example food, books, tech or parenting' }), text('followers', 'Total followers', { options: ['Under 1K', '1K to 10K', '10K to 100K', '100K to 1M', 'Over 1M'] }),
      text('message', 'Past brand work and usual reach', { area: true, max: 4000, required: false, wide: true })]
  },
  career: {
    title: 'Job application', button: 'Apply', path: '/careers',
    fields: [text('name', 'Full name', { auto: 'name' }), text('role', 'Role', { options: roles.map((r) => r[0]) }), text('email', 'Email', { type: 'email', auto: 'email' }), text('phone', 'Phone', { type: 'tel', auto: 'tel' }), text('portfolio', 'Portfolio or CV link', { required: false, wide: true }), text('message', 'Why Brand Set Go?', { area: true, max: 4000, wide: true })]
  }
};
