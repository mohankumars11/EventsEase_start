#!/usr/bin/env node
/**
 * Pull everything the website says about the product out of the app itself.
 *
 *   node scripts/sync-from-app.mjs [--app ../EventsEase_start]
 *
 * The site must say what the app does, in the app's words: the 35 services,
 * the 18 celebration categories and their 438 occasions, the questions the
 * app asks for each service, the customer policies and the partner agreement.
 * Retyping any of that would drift the day the app changes, and terms that
 * disagree with the app are worse than none. So the app's own modules are
 * bundled with the app's own esbuild, run, and written to
 * src/data/app.json. The art and the Manrope files are copied as files. No
 * logo or launcher icon is ever copied — the site shows the name as text only.
 *
 * Re-run after any change to the app's catalogue, policies or partner terms.
 */
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { pathToFileURL } from 'node:url'

const SITE = resolve(new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'))
const argApp = process.argv.indexOf('--app')
const APP = resolve(argApp > 0 ? process.argv[argApp + 1] : join(SITE, '..', 'EventsEase_start'))
if (!existsSync(join(APP, 'src/customer/data/trades.js'))) { console.error(`sync: no app checkout at ${APP}`); process.exit(1) }

const esbuild = (await import(pathToFileURL(join(APP, 'node_modules/esbuild/lib/main.js')).href)).default

/* The entry runs inside the app's tree so every bare import resolves
   against the app's node_modules (react, lucide-react). */
const ENTRY = `
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import * as LUCIDE from 'lucide-react'
export { TRADES, TRADE_GROUPS } from './src/customer/data/trades.js'
export { CATEGORIES, OCCASIONS } from './src/customer/data/occasions.js'
export { FAMILIES } from './src/customer/data/families.js'
export { signatureTrade } from './src/customer/data/art.js'
export { getSambramoTradePictogramSvg } from './src/assets/sambramo/pictograms/hd-34.js'
import Glyph3D from './src/customer/ui/Glyph3D.jsx'
import RazorpayLogo from './src/customer/ui/RazorpayLogo.jsx'
/* Razorpay's own logo, as the app draws it where a customer pays (ui/RazorpayLogo.jsx, path for path from razorpay.com). */
export const razorpay = { word: renderToStaticMarkup(createElement(RazorpayLogo, { className: 'rzp' })), glyph: renderToStaticMarkup(createElement(RazorpayLogo, { glyph: true, className: 'rzp' })) }
/* The home icon row's modelled marks, as the app draws them. Each render
   gets its own id prefix, so two marks on one page never share a gradient. */
export const glyph = (id, size) => renderToStaticMarkup(createElement(Glyph3D, { id, size }), { identifierPrefix: 'g' + id.replace(/[^a-z0-9]/gi, '') + '-' })
export { POLICIES, POLICY_LIST, POLICY_VERSION, LADDER, SUPPORT, GRIEVANCE as CUSTOMER_GRIEVANCE } from './src/customer/data/policies.js'
export { PARTNER_RULES, PARTNER_TERMS_LONG, PARTNER_TERMS_VERSION } from './src/config/partnerTerms.js'
export { ENTITY, GRIEVANCE } from './src/config/legal.js'
export { MAX_TRADES } from './src/config/listingCap.js'
export { TEMPLATES as INVITE_TEMPLATES } from './src/customer/data/inviteTemplates.js'
export { specFor, experienceFor, pickId } from './src/customer/data/prefSpecs.js'
export { needsFor } from './src/customer/lib/needs.js'
export { PLATFORM_FEE_RATE } from './src/config/instantBooking.js'
export const ICON_NAMES = ["Zap", "ShieldCheck", "BadgeCheck", "IndianRupee", "CalendarCheck2", "RotateCcw", "Check", "CheckCircle2", "X", "Phone", "PhoneMissed", "PhoneCall", "MessageCircle", "Clock3", "Wallet", "MapPin", "Navigation", "Search", "Mic", "Sparkles", "Users", "Inbox", "Lock", "Ban", "Percent", "Undo2", "AlertTriangle", "ArrowRight", "ArrowUpRight", "ArrowLeft", "ChevronRight", "ChevronDown", "Menu", "Mail", "Headset", "Gift", "Heart", "FileText", "Scale", "EyeOff", "Eye", "Store", "Smartphone", "Download", "Play", "PartyPopper", "CalendarDays", "Camera", "Truck", "HandCoins", "Banknote", "Route", "Radar", "Timer", "Handshake", "Fingerprint", "Landmark", "Languages", "PenLine", "Layers", "Crown", "Receipt", "TrendingUp", "UserCheck", "Home", "Building2", "Bell", "Share2", "Ticket", "Plus", "Minus", "Leaf", "Flame", "Utensils", "Music", "Star", "Info", "Globe", "Shield", "CircleDollarSign", "Clock", "RefreshCw", "Send", "Hourglass", "LayoutGrid", "ScanSearch", "Pause", "SkipForward", "SkipBack", "ChevronLeft", "QrCode", "Image", "Bus", "Sun", "Moon", "Music2", "Copy", "UserPlus", "Trophy", "Megaphone", "Coins", "CircleHelp", "CalendarClock", "MessageSquare", "Flower2", "Disc3", "HeartHandshake", "Monitor", "Apple", "UserRound", "House", "CreditCard", "Briefcase", "BellRing", "ListChecks", "Upload", "IdCard", "Package"]
export const iconOf = n => LUCIDE[n] ?? null
/* Inline SVG in HTML needs no xmlns, and lucide's own class names are dead
   weight repeated a few hundred times a page. */
export const svg = C => renderToStaticMarkup(createElement(C, { size: 24, strokeWidth: 1.75, 'aria-hidden': 'true' })).replace(' xmlns="http://www.w3.org/2000/svg"', '').replace(/ class="lucide[^"]*"/, '')
`
const tmp = mkdtempSync(join(tmpdir(), 'sbm-sync-'))
const out = join(tmp, 'app.mjs')
await esbuild.build({
  stdin: { contents: ENTRY, resolveDir: APP, loader: 'js' },
  bundle: true, platform: 'node', format: 'esm', outfile: out, logLevel: 'error',
  jsx: 'automatic', loader: { '.js': 'jsx', '.jsx': 'jsx', '.webp': 'empty', '.png': 'empty', '.jpg': 'empty', '.svg': 'empty', '.css': 'empty' },
  /* data/art.js lists its pictures with Vite's import.meta.glob; outside
     Vite there are none to list, so it is handed an empty one. */
  define: { 'import.meta.env': '{}', 'import.meta.glob': '__sbm_glob' },
  /* react-dom/server is CommonJS and requires Node built-ins; ESM output
     has no `require`, so give it one rooted in the app's tree. */
  banner: { js: `import { createRequire as __cr } from 'node:module'; const require = __cr(${JSON.stringify(join(APP, 'package.json'))}); const __sbm_glob = () => ({});` },
})
const A = await import(pathToFileURL(out).href)
rmSync(tmp, { recursive: true, force: true })

/* ── Services ─────────────────────────────────────────────────────────── */
const slug = id => id.replace(/_/g, '-')
const OCC = Object.fromEntries(A.OCCASIONS.map(o => [o.id, o]))
/* A service is described at the occasion it is most often booked for, so
   the questions read naturally: a priest at a housewarming, a cake at a
   birthday, a planner at a wedding. Falls back to the first occasion that
   lists the trade at all. */
const SHOWCASE = {
  wedding_planning: 'wedding-ceremony', bridal_makeup_hair: 'wedding-ceremony', mehendi_artist: 'mehendi-ceremony', trousseau_gift_packing: 'wedding-ceremony',
  priest_rituals: 'housewarming-ceremony', cake_desserts: 'birthday-party', catering_food: 'birthday-party', photography: 'birthday-party',
  restaurant: 'birthday-party', anchor_mc: 'corporate-annual-day', sound_av: 'corporate-annual-day', event_planning: 'birthday-party',
}
const occFor = id => OCC[SHOWCASE[id]] ?? A.OCCASIONS.find(o => (o.must ?? []).includes(id)) ?? A.OCCASIONS.find(o => (o.often ?? []).includes(id)) ?? OCC['birthday-party'] ?? A.OCCASIONS[0]
const label = p => (Array.isArray(p) ? p[1] ?? p[0] : typeof p === 'object' && p ? p.label ?? p.title ?? p.id : String(p))
/* The same resolution the app's PrefPanel (partnerOptions) does: a pick is
   an option id, or [id, label, line]; the label is the partner's own
   option in the customer's words. Without a mapped key, the pick is
   already a label. Budget questions are left off — the site shows no
   prices. */
const picksOf = (tradeId, q) => {
  const all = q.k ? (A.needsFor(tradeId).find(x => x.key === q.k)?.options ?? []) : []
  const raw = q.pick ?? (all.length ? all.slice(0, 6) : q.options ?? [])
  return raw.map(x => {
    if (Array.isArray(x) && x[1]) return x[1]
    const o = all.find(y => y.id === A.pickId(x))
    return o ? o.label : typeof x === 'string' && !/^[a-z0-9_]+$/.test(x) ? x : label(x)
  }).filter(v => v && !/^[a-z0-9_]+$/.test(v) && !/₹/.test(v)).slice(0, 6)
}

const services = A.TRADES.map(t => {
  const o = occFor(t.id)
  let ask = { line: null, qs: [] }
  try { ask = A.specFor(o, t.id, { guests: 80, hours: 4 }) } catch { /* trade with no spec */ }
  let tiers = null
  try { tiers = A.experienceFor(o, t.id, { guests: 80, hours: 4 }) } catch { /* none */ }
  /* The card tone is the service family's (data/families.js), as the app's ServiceCard paints it. */
  const fam = A.FAMILIES.find(f => f.trades.includes(t.id))
  return {
    id: t.id, slug: slug(t.id), label: t.label, why: t.why, group: t.group, name: t.name, archetype: t.archetype,
    family: fam?.id ?? null, tone: fam?.tone ?? '#F3ECFF',
    icon: A.svg(t.icon),
    at: { id: o.id, name: o.name },
    line: ask.line,
    /* The question as the app draws it: a choice list (picks), hours (a row of
       durations), a count (a stepper with its unit) or yes/no. */
    asks: (ask.qs ?? []).map(q => ({
      q: q.q ?? q.title ?? q.label ?? q.ask ?? '',
      type: q.type ?? 'many',
      picks: q.type === 'hours' ? (q.picks ?? []).map(h => `${h} hours`) : q.type === 'count' || q.type === 'yesno' ? [] : picksOf(t.id, q),
      def: q.type === 'hours' ? `${q.def ?? ''}` : q.type === 'count' ? q.def ?? null : null,
      unit: q.unit ?? null,
      sub: typeof q.sub === 'string' ? q.sub : null,
    })).filter(q => q.q && !/budget/i.test(q.q)),
    tiers: tiers && typeof tiers === 'object' ? Object.fromEntries(Object.entries(tiers).filter(([k]) => ['ESSENTIAL', 'SIGNATURE', 'VIP'].includes(k)).map(([k, v]) => [k, Array.isArray(v) ? v : [String(v)]])) : null,
  }
})
const groups = A.TRADE_GROUPS.map(g => ({ id: g.id, label: g.label, chip: g.chip, trades: g.trades.map(t => t.id) }))

/* ── Celebrations ─────────────────────────────────────────────────────── */
const categories = A.CATEGORIES.map(c => ({
  id: c.id, label: c.label, short: c.short, line: c.line, tone: c.tone, signature: c.signature,
  /* sig: the trade whose pictogram stands in until the occasion has its own picture (data/art.js). */
  occasions: A.OCCASIONS.filter(o => o.category === c.id).map(o => ({ id: o.id, name: o.name, featured: !!o.featured, must: o.must ?? [], often: o.often ?? [], tone: o.tone ?? c.tone, sig: A.signatureTrade(o) })),
}))

/* ── Policies & partner agreement, verbatim ───────────────────────────── */
const policies = Object.fromEntries(A.POLICY_LIST.map(k => [k, A.POLICIES[k]]))

const icons = {}
const missing = []
for (const n of A.ICON_NAMES) { const C = A.iconOf(n); if (C) icons[n] = A.svg(C); else missing.push(n) }
if (missing.length) console.log(`sync: lucide has no ${missing.join(', ')}`)

/* ── Rewards and invitations, read from source ─────────────────────────
   rewards.js imports the Supabase client, so it is not bundled; its two
   offer constants are plain object literals, read straight from the file.
   Same for what an invitation includes (InviteNew.jsx RSVP_INCLUDES). */
const readConst = (file, name) => {
  const src = readFileSync(join(APP, file), 'utf8')
  const m = src.match(new RegExp(`(?:export )?const ${name} = (\\{[^}]*\\}|\\[[^\\]]*\\])`))
  if (!m) throw new Error(`sync: ${name} not found in ${file}`)
  return Function(`"use strict"; return (${m[1]})`)()
}
const rewardsSrc = readFileSync(join(APP, 'src/customer/lib/rewards.js'), 'utf8')
const freeRsvp = rewardsSrc.match(/kind: 'free_rsvp'[^\n]*?title: '([^']+)'[^\n]*?what: '([^']+)'[^\n]*?\+ (\d+) \* 864e5/)
if (!freeRsvp) throw new Error('sync: free invitation voucher not found in rewards.js')
const rewards = {
  welcome: readConst('src/customer/lib/rewards.js', 'WELCOME'),
  referral: readConst('src/customer/lib/rewards.js', 'REFERRAL'),
  freeInvite: { title: freeRsvp[1], what: freeRsvp[2], days: Number(freeRsvp[3]) },
}
const inviteIncludes = readConst('src/customer/screens/InviteNew.jsx', 'RSVP_INCLUDES')

/* ── The Home screen's own lists (screens/Home.jsx) ──────────────────────
   The spotlight rails are [id, badge, hook]: the site keeps the hook (what
   the occasion is) and drops the badge — "Most booked", "Trending" and
   "Loved by moms" are claims a pre-launch site cannot back. */
const readList = (file, name) => {
  const src = readFileSync(join(APP, file), 'utf8')
  const m = src.match(new RegExp(`const ${name} = (\\[[\\s\\S]*?\\n\\])`))
  if (!m) throw new Error(`sync: ${name} not found in ${file}`)
  return Function(`"use strict"; return (${m[1]})`)()
}
const HOME = 'src/customer/screens/Home.jsx'
const home = {
  spotOcc: readList(HOME, 'SPOT_OCC').map(([id, , hook]) => ({ id, hook })).filter(x => OCC[x.id]),
  spotSvc: readList(HOME, 'SPOT_SVC').map(([id, , hook]) => ({ id, hook })).filter(x => A.TRADES.some(t => t.id === x.id)),
  bookable: readConst(HOME, 'BOOKABLE'),
  chip: readConst(HOME, 'CHIP'),
  /* The Instant Booking faces: [top, sub, mark] — every one a fact. */
  flaps: readList(HOME, 'FLAPS'),
  /* The live line under an occasion card (ui/art.jsx). */
  hooks: readConst('src/customer/ui/art.jsx', 'HOOKS'),
}
/* The icon row's 3D marks: every category, every service group, and All. */
const glyphs = Object.fromEntries([...A.CATEGORIES.map(c => c.id), ...A.TRADE_GROUPS.map(g => `svc:${g.id}`)].map(id => [id, A.glyph(id, 48)]))

const data = {
  rewards, inviteIncludes, home, glyphs, razorpay: A.razorpay,
  icons,
  syncedAt: new Date().toISOString(),
  counts: {
    services: services.length, categories: categories.length, occasions: A.OCCASIONS.length,
    inviteDesigns: A.INVITE_TEMPLATES.length, maxTrades: A.MAX_TRADES, feePct: Math.round(A.PLATFORM_FEE_RATE * 100),
  },
  services, groups, categories,
  policies, policyList: A.POLICY_LIST, policyVersion: A.POLICY_VERSION, ladder: A.LADDER,
  support: A.SUPPORT, customerGrievance: A.CUSTOMER_GRIEVANCE,
  partner: { version: A.PARTNER_TERMS_VERSION, rules: A.PARTNER_RULES, long: A.PARTNER_TERMS_LONG },
  entity: A.ENTITY, grievance: A.GRIEVANCE,
}
mkdirSync(join(SITE, 'src/data'), { recursive: true })
writeFileSync(join(SITE, 'src/data/app.json'), JSON.stringify(data, null, 1))

/* ── Files: art and fonts ─────────────────────────────────────────────── */
const ART = join(APP, 'src/customer/art')
const artOut = join(SITE, 'public/art')
mkdirSync(artOut, { recursive: true })
let copied = 0
for (const f of readdirSync(ART)) {
  if (!f.endsWith('.webp') || f.startsWith('promo-')) continue // promo art carries invented ratings and prices
  copyFileSync(join(ART, f), join(artOut, f)); copied++
}
/* The 1024 px originals the app's spotlight shows large. */
mkdirSync(join(artOut, 'hd'), { recursive: true })
for (const f of readdirSync(join(ART, 'hd'))) if (f.endsWith('.webp')) { copyFileSync(join(ART, 'hd', f), join(artOut, 'hd', f)); copied++ }
/* Each trade's pictogram — what a card shows until it has its own picture. */
mkdirSync(join(artOut, 'picto'), { recursive: true })
for (const t of A.TRADES) writeFileSync(join(artOut, 'picto', `${t.id}.svg`), A.getSambramoTradePictogramSvg(t.name))
mkdirSync(join(SITE, 'public/fonts'), { recursive: true })
for (const f of ['Manrope-latin.woff2', 'Manrope-latin-ext.woff2']) copyFileSync(join(APP, 'public/fonts', f), join(SITE, 'public/fonts', f))
/* No launcher icon, no logo: the website never shows a Sambramo logo
   (Mohan, 30 Nov). The name appears only as text. */

console.log(`sync: ${services.length} services · ${categories.length} categories · ${A.OCCASIONS.length} occasions · ${A.INVITE_TEMPLATES.length} invite designs · ${copied} art files · policy ${A.POLICY_VERSION} · partner terms ${A.PARTNER_TERMS_VERSION}`)
const noAsk = services.filter(s => !s.asks.length).map(s => s.id)
if (noAsk.length) console.log(`sync: ${noAsk.length} services have no question spec (fine — the page shows their line only): ${noAsk.join(', ')}`)
