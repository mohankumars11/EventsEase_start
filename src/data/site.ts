/**
 * The website's own words. Everything about the PRODUCT (services,
 * occasions, questions, policies, partner terms) comes from the app via
 * src/data/app.json — re-run `npm run sync` after the app changes. This
 * file holds only what the website says around it.
 *
 * Honesty rules (scripts/check-site.mjs enforces them on every build):
 * Sambramo has not launched, so no counts of customers or partners, no
 * ratings, no reviews, no "India's first", no prices beyond ₹0, no booking
 * on the site. Customers are Bengaluru only.
 */
import app from './app.json'

export const SITE = {
  name: 'Sambramo',
  url: 'https://sambramo.in',
  tagline: 'Event Booking Done In Minutes',
  city: 'Bengaluru',
  description:
    'Be in the photos, not on the phone. Sambramo is the celebration app for Bengaluru: pick the occasion, answer a few questions, and verified masters near you reply live with exact prices. Pay only after a master accepts.',
}

/* Store listings — one app for hosts, one for masters, each on both stores.
   The Android ids are the app's own (android/app/build.gradle). There is no
   iOS build in the app repository yet (no ios/ folder), so the App Store
   listings have no URL: until PUBLIC_APPSTORE_CUSTOMER / _PARTNER are set at
   build time, the App Store badge says "Coming soon" and leads to /download.
   PUBLIC_APK_CUSTOMER / _PARTNER, when set, is a direct .apk download that
   Android visitors get instead of the Play page (for before the listing is
   live). Every QR code and "Book now" goes through /app or /partner-app,
   which send each visitor to the right download for their phone. */
const env = (import.meta as any).env ?? {}
export const STORE = {
  customer: {
    id: 'com.sambramo.app',
    name: 'SAMBRAMO',
    for: 'For hosts — plan, book and pay',
    smart: '/app',
    play: env.PUBLIC_PLAY_CUSTOMER || 'https://play.google.com/store/apps/details?id=com.sambramo.app',
    ios: env.PUBLIC_APPSTORE_CUSTOMER || '',
    apk: env.PUBLIC_APK_CUSTOMER || '',
    get url() { return this.play },
  },
  partner: {
    id: 'com.sambramo.partner',
    name: 'SAMBRAMO Partner',
    for: 'For masters — requests, jobs, earnings',
    smart: '/partner-app',
    play: env.PUBLIC_PLAY_PARTNER || 'https://play.google.com/store/apps/details?id=com.sambramo.partner',
    ios: env.PUBLIC_APPSTORE_PARTNER || '',
    apk: env.PUBLIC_APK_PARTNER || '',
    get url() { return this.play },
  },
}

/* The business address search engines (and later the footer) show. Only the
   city is settled today; add the street and PIN when the Bengaluru office is
   fixed — null fields are simply left out of the structured data. */
export const ADDRESS = {
  streetAddress: null as string | null,
  addressLocality: 'Bengaluru',
  addressRegion: 'Karnataka',
  postalCode: null as string | null,
  addressCountry: 'IN',
}

export const CONTACT = {
  help: app.support.email,
  grievance: app.customerGrievance.email,
  hours: app.customerGrievance.hours,
}

export const NAV = [
  { href: '/celebrations', label: 'Celebrations' },
  { href: '/services', label: 'Services' },
  { href: '/how-it-works', label: 'How it works' },
  { href: '/rewards', label: 'Rewards' },
  { href: '/safety', label: 'Safety' },
  { href: '/partners', label: 'For partners' },
]

export const COUNTS = app.counts

/* ─────────────────────────────────────────────────────────────────────
   Problems and solutions, both ways. Each problem carries a small
   "artifact" — what the usual way actually looks like on your phone —
   and each answer the thing in the Sambramo app that replaces it.
   ───────────────────────────────────────────────────────────────────── */
export type Pain = { kind: 'calls' | 'chat' | 'bill' | 'list' | 'toast'; lines: string[] }
export type Fix = { kind: 'offers' | 'held' | 'bill' | 'refund' | 'track' | 'matched' | 'request' | 'brief' | 'payout' | 'ladder' | 'private' | 'rotate'; lines: string[] }
export type Problem = { id: string; title: string; pain: Pain; answer: string; detail: string; fix: Fix }

export const HOST_PROBLEMS: Problem[] = [
  {
    id: 'price',
    title: '“Call for price.”',
    pain: { kind: 'calls', lines: ['Decorator · missed call', 'Caterer · “will send rate tomorrow”', 'Photographer · missed call', 'Decorator · “price depends, sir”'] },
    answer: 'Answer once. Get exact prices back.',
    detail: 'Tell Sambramo the occasion, the date and what you want. Masters near you reply live with the exact price for your answers, side by side.',
    fix: { kind: 'offers', lines: ['Photography · Signature', 'Décor & flowers · Standard', 'Catering · per plate'] },
  },
  {
    id: 'advance',
    title: 'Advance first, to a stranger.',
    pain: { kind: 'chat', lines: ['Madam, 50% advance to block the date', 'UPI only please', 'Then only we can confirm'] },
    answer: 'Free to ask. Pay only after a master accepts.',
    detail: 'Sending a request costs nothing. When a master accepts, you pay Sambramo — not the master — and we hold it until your event is done.',
    fix: { kind: 'held', lines: ['You pay', 'Sambramo holds it', 'Event done', 'Master is paid'] },
  },
  {
    id: 'extras',
    title: 'The bill that keeps growing.',
    pain: { kind: 'bill', lines: ['+ transport extra', '+ setup charges', '+ helper bata', '+ miscellaneous'] },
    answer: 'The price you see is the price you pay.',
    detail: 'No booking fee is added at checkout, and an offer never takes a booking below the master’s own price. Extras are asked about up front, not discovered on the day.',
    fix: { kind: 'bill', lines: ['Your price', 'Booking fee', 'No surprises'] },
  },
  {
    id: 'vanish',
    title: 'Two days to go. They cancel.',
    pain: { kind: 'chat', lines: ['Sorry madam, that date is not possible now', 'Some emergency', 'Advance we will adjust next time'] },
    answer: 'A master cancels? Everything back.',
    detail: 'If a master cancels or does not turn up, you get a full refund for that booking, and we look for another verified master for the same date.',
    fix: { kind: 'refund', lines: ['Full refund', 'Finding another master'] },
  },
  {
    id: 'day',
    title: 'Eight vendors. Eight “where are you?”',
    pain: { kind: 'chat', lines: ['Where are you? Guests have started coming', 'Bro 10 minutes', 'Which gate?'] },
    answer: 'Watch every master arrive, live.',
    detail: 'Once a booking is paid, on the day you can follow each master on the map as they come — the way you follow a ride. Their home or shop is never shown.',
    fix: { kind: 'track', lines: ['Photographer · on the way', 'Décor team · arrived', 'Caterer · setting up'] },
  },
  {
    id: 'directory',
    title: 'A thousand profiles to scroll.',
    pain: { kind: 'list', lines: ['Showing page 1 of 64', 'Sort by: relevance', 'Sponsored', 'Sponsored'] },
    answer: 'No directory. Only masters who can.',
    detail: 'Sambramo asks only masters who can do your date, your area and your guest count. Every one is ID-verified before their listing goes live.',
    fix: { kind: 'matched', lines: ['Your date — free', 'Your area — covered', 'Your guests — fits', 'ID-verified'] },
  },
]

export const PARTNER_PROBLEMS: Problem[] = [
  {
    id: 'leads',
    title: 'Paying for leads ten others also got.',
    pain: { kind: 'toast', lines: ['New lead!', 'This enquiry was also sent to 9 other businesses', 'Renew your plan to see the number'] },
    answer: 'A request comes to you alone first.',
    detail: 'No joining fee, no monthly fee, nothing taken for showing you work. Each request reaches one partner first, with a reply-by time, before anyone else sees it.',
    fix: { kind: 'request', lines: ['New request · for you only', 'Reply by 30 min'] },
  },
  {
    id: 'ghost',
    title: 'They ask, haggle, and vanish.',
    pain: { kind: 'chat', lines: ['Hi rate?', 'Too much. Final?', 'Will check with family and tell'] },
    answer: 'Every request is a real brief.',
    detail: 'The date, the place, the guest count and exactly what they picked arrive with the request. Accept it as asked, or send your own quotation.',
    fix: { kind: 'brief', lines: ['Housewarming · Sat', 'Jayanagar', '120 guests', 'Priest · Kannada · Smarta'] },
  },
  {
    id: 'chase',
    title: 'Chasing your money after the event.',
    pain: { kind: 'chat', lines: ['Sir balance pending', 'Will do on Monday', 'Sir?'] },
    answer: 'The money exists before you set out.',
    detail: 'The customer pays Sambramo after you accept and the balance before the event. We hold it and release your earning once the event is done — usually within a day.',
    fix: { kind: 'payout', lines: ['Held for this job', 'Event done', 'Released to your bank'] },
  },
  {
    id: 'late',
    title: 'A late cancellation, and nothing to show.',
    pain: { kind: 'toast', lines: ['Customer cancelled', 'Date was blocked for 3 weeks', 'Other enquiries declined'] },
    answer: 'A published ladder, agreed before anyone pays.',
    detail: 'The later a customer cancels, the less comes back to them — because you turned other work away for that date. The rules are set before the booking, not argued after it.',
    fix: { kind: 'ladder', lines: ['15+ days', '7–15 days', 'Under 7 days', 'Within 48 h'] },
  },
  {
    id: 'address',
    title: 'Your home number and address, passed around.',
    pain: { kind: 'chat', lines: ['Send your shop location', 'My cousin also wants your number', 'Can we pay you directly?'] },
    answer: 'Your location stays yours.',
    detail: 'Customers never see where you live or work. They see you on the map only during the trip to their event, once it is booked and paid.',
    fix: { kind: 'private', lines: ['Home & shop · never shown', 'Live only on the trip'] },
  },
  {
    id: 'big',
    title: 'The same big names win every job.',
    pain: { kind: 'list', lines: ['Featured', 'Featured', 'Premium member', 'Top listed'] },
    answer: 'Backups rotate. Fairly.',
    detail: 'When Sambramo picks the backup partners for a request, it rotates by who has had the fewest accepted jobs in the last 30 days — so good work gets its turn.',
    fix: { kind: 'rotate', lines: ['Fewest jobs this month', 'goes first'] },
  },
]

/* ─────────────────────────────────────────────────────────────────────
   The customer journey, in the app's own order.
   ───────────────────────────────────────────────────────────────────── */
export const JOURNEY = [
  {
    scene: 'home', n: '01', title: 'Pick the occasion — or just one service',
    body: `Two doors, like the app: Celebrations, with ${app.counts.occasions} occasions in ${app.counts.categories} categories, or Book a Service, with ${app.counts.services} services on their own. From a naming ceremony to an annual day, each one already knows what it usually needs.`,
  },
  {
    scene: 'ask', n: '02', title: 'Answer a few questions, one at a time',
    body: 'When, where, how many guests, and what you would love. Every question has “type my own”, nothing is mandatory that does not need to be, and your answers become the price.',
  },
  {
    scene: 'live', n: '03', title: 'Masters near you answer live',
    body: 'Ask every eligible master at once, or choose one yourself. Replies arrive with their reply-by time — 30 minutes when the event is within two days.',
  },
  {
    scene: 'offers', n: '04', title: 'Compare, chat, negotiate, accept',
    body: 'Put up to four offers side by side with the differences highlighted. Chat in the app, ask for a better price, and accept the one you want.',
  },
  {
    scene: 'pay', n: '05', title: 'Pay only after a master accepts',
    body: 'Block the date with a token, pay an advance, or pay in full. Sambramo holds the money and releases it to the master after your event.',
  },
  {
    scene: 'day', n: '06', title: 'Celebrate. Watch them arrive.',
    body: 'On the day, follow every master on the live map as they come. Mark it done, and the master is paid. You call no one.',
  },
]

/* What sits around a booking, in the app today. */
export const FEATURES = [
  { id: 'invites', title: 'Invitations with RSVP', body: `Designs made for all ${app.counts.occasions} occasions. One-tap RSVP for every guest, a live headcount, and food and function counts.`, art: 'occ-housewarming-ceremony' },
  { id: 'care', title: 'Guest care', body: 'Who is travelling, who needs a pickup or a room, and who is VIP — collected with the RSVP, in one place.', art: 'occ-wedding-reception' },
  { id: 'tiers', title: 'Essential, Signature, VIP — measured', body: 'A level means the same with every master: judged on real hours and what is included, not on what a package is called.', art: 'svc-photography' },
  { id: 'menu', title: 'Menus written for you', body: 'Sambramo writes the menu for your occasion; every caterer who fits quotes for exactly it. Veg is asked, never guessed.', art: 'svc-catering_food' },
  { id: 'track', title: 'Event-day live map', body: 'After you have paid, follow each master on the way to your event. Only you see it, and only on the day.', art: 'svc-passenger_transport' },
  { id: 'sambu', title: 'Sambu, cheering you on', body: 'A small buddy who walks you through the questions — and never makes one feel like a form.', art: 'sambu' },
]

/* The promises the app's own home screen makes, word for word in spirit. */
export const PROMISES = [
  { icon: 'ShieldCheck', title: 'Free to request', body: 'Sending a request costs nothing. You pay only after a master accepts.' },
  { icon: 'BadgeCheck', title: 'ID-verified masters', body: 'Every master is verified before their listing goes live.' },
  { icon: 'Wallet', title: 'Your money is held', body: 'You pay Sambramo, not the master. It is released after your event.' },
  { icon: 'RotateCcw', title: 'Master cancels? Full refund', body: 'Everything back, and we look for another master for your date.' },
  { icon: 'IndianRupee', title: 'No hidden charges', body: 'No booking fee is added. The price you see is the price you pay.' },
  { icon: 'EyeOff', title: 'Locations stay private', body: 'Masters’ homes and shops are never shown. Your address goes only to the masters you book.' },
]

/* Partner onboarding, as the partner app runs it. */
export const PARTNER_STEPS = [
  { n: '1', title: 'Pick your trades', body: `Choose from ${app.counts.services} trades. List up to ${app.counts.maxTrades} — the ones you are best at.` },
  { n: '2', title: 'List what you have actually done', body: 'Your services, packages and rates, tapped in square choices — no long forms. Caterers start from the Sambramo menu catalogue.' },
  { n: '3', title: 'Verify yourself', body: 'Aadhaar and your bank account, checked inside the app, so customers can trust you and you can be paid.' },
  { n: '4', title: 'A person reads it', body: 'Your listing is reviewed by a person within 24 hours. You can see exactly what you sent.' },
  { n: '5', title: 'Go live, get requests', body: 'Requests arrive with a reply-by time. Accept, quote, or decline — your calendar, your call.' },
]

export const HOST_FAQ = [
  { q: 'Can I book on this website?', a: 'No — bookings, chats, payments and tracking all happen in the Sambramo app, so every booking is protected. Download it from Google Play.' },
  { q: 'Which cities is Sambramo in?', a: 'Sambramo is live for customers in Bengaluru. More cities will follow; the app will tell you when yours opens.' },
  { q: 'Does sending a request cost anything?', a: 'No. Sending a request is free, and you can withdraw it any time before a master accepts. You pay only after a master accepts.' },
  { q: 'Who are the “masters”?', a: 'Independent, verified professionals and businesses — photographers, caterers, priests, decorators, DJs, transport and more. Each one is ID-verified before their listing goes live.' },
  { q: 'Where does my money go?', a: 'You pay Sambramo, through Razorpay. We hold it and release it to the master after your event, as the cancellation policy describes. Sambramo never stores your card details.' },
  { q: 'What if a master cancels?', a: 'You get a 100% refund of what you paid for that booking, and we try to find you another verified master for the same date.' },
  { q: 'Can I book just one thing — only a photographer, only a cake?', a: `Yes. “Book a Service” lets you book any of the ${app.counts.services} services on its own, without planning a whole event.` },
  { q: 'Is alcohol supplied?', a: 'No. Sambramo and its masters do not sell or supply alcohol. Bar masters bring mocktail counters, glassware and trained staff. If you serve alcohol, you arrange it with the licence your state requires.' },
]

export const PARTNER_FAQ = [
  { q: 'What does it cost to join?', a: 'Nothing. No joining fee, no monthly fee, and nothing taken for showing you work.' },
  { q: 'How does Sambramo earn?', a: `From your rate, Sambramo keeps a fee of ${app.counts.feePct}%, already deducted from the earning shown on every job before you accept. Customers see one Sambramo price — your rate plus Sambramo’s service margin, which you never pay. Any offer a customer gets comes out of that margin, never out of your rate.` },
  { q: 'When am I paid?', a: 'The customer pays after you accept, and the balance before the event. Sambramo holds it and releases your earning once the event is completed and nothing is disputed — in practice within 24 hours of the event ending.' },
  { q: 'Can I decline jobs?', a: 'Yes. You set your availability and can decline any request. Only accept what you can actually do — accepting blocks the date for you.' },
  { q: 'Which cities?', a: 'Sambramo introduces customers to event professionals in Bengaluru. Build your name here first.' },
  { q: 'How many trades can I list?', a: `Up to ${app.counts.maxTrades}. Pick the trades you are genuinely best at — a shorter list you can deliver earns more than a long one you cannot.` },
]
