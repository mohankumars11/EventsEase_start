#!/usr/bin/env node
/**
 * The gate `npm run build` ends with. It reads every built page and fails
 * the build on:
 *
 *  1. Claims Sambramo cannot back up. It has not launched: no customer
 *     counts, ratings, reviews, "India's first", prices (beyond ₹0), or a
 *     customer city other than Bengaluru. Policy pages may quote the ₹
 *     figures the policies themselves contain.
 *  2. Policies that drift from the app. Every line of every customer
 *     policy and of the partner agreement in src/data/app.json must appear
 *     word for word on its page — "same as the app" is checked, not hoped.
 *  3. A footer missing any service (every page must list all of them).
 *  4. Broken internal links or images, a page without exactly one <h1>,
 *     a missing description, duplicate titles, wrong store ids.
 *  6. Any orange. Mohan, 30 Nov: the colour is the Sambramo splash (flat
 *     #5B21A8), not the old coral sunrise — so every built stylesheet is
 *     scanned for orange-hued colours and the retired sunrise reds.
 *  8. A brand name not set as the mark: every "Sambramo" in page text must
 *     carry .tm, so it reads SAMBRAMO in the same capitals everywhere.
 *  7. Any face but Manrope (and Noto Sans Kannada, for the one Kannada
 *     word, which Manrope cannot set) — the splash's type is Manrope only.
 *  5. Any logo. Mohan, 30 Nov: "never use any logo for Sambramo" — no
 *     icon or logo image, no favicon mark, no apple-touch icon, no logo in
 *     structured data. The name appears as text only.
 *
 * It WARNS (does not fail) on [bracketed] placeholders the app's policies
 * still carry — they are real gaps to fill before launch.
 */
import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs'
import { join, relative } from 'node:path'

const ROOT = 'dist'
if (!existsSync(ROOT)) { console.error('check-site: no dist/ — run astro build first'); process.exit(1) }
const app = JSON.parse(readFileSync('src/data/app.json', 'utf8'))
const walk = d => readdirSync(d).flatMap(f => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : p.endsWith('.html') ? [p] : [] })
const pages = walk(ROOT).map(p => ({ file: p, route: '/' + relative(ROOT, p).replace(/\\/g, '/').replace(/index\.html$/, '').replace(/\.html$/, '').replace(/\/$/, ''), html: readFileSync(p, 'utf8') }))
  .map(p => ({ ...p, route: p.route === '/' ? '/' : p.route.replace(/\/$/, '') }))

const decode = s => s.replace(/&amp;/g, '&').replace(/&#39;|&#x27;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
const textOf = html => decode(html.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ')
/* The same text with a space where every tag was: what a reader sees as
   separate words stays separate (the policy check needs the joined form,
   so "SAMBRAMO’s" still matches the app's "Sambramo’s"). */
const wordsOf = html => decode(html.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ')
const norm = s => s.replace(/\s+/g, ' ').trim()

let fails = 0, warns = 0
const fail = (route, why, ctx = '') => { fails++; console.error(`✗ ${route}: ${why}${ctx ? ` — “${ctx}”` : ''}`) }
const warn = (route, why) => { warns++; console.warn(`! ${route}: ${why}`) }

const RULES = [
  [/\bIndia'?s\s+(first|only|largest|best|leading|top|biggest|no\.?\s*1|number\s+one)\b/i, 'unverifiable national superlative'],
  [/\b(the\s+)?(first|only|largest|biggest|leading|best)\s+(platform|app|network|marketplace|company)\b/i, 'unverifiable superlative'],
  /* A count never starts with 0 — "03 Masters near you" is a step number. */
  [/\b[1-9][\d,]*\+?\s+(happy\s+)?(customers?|clients?|families|users|reviews?|bookings?|vendors|partners|masters)\b/i, 'invented count'],
  [/\b(events?|celebrations?|weddings?)\s+(delivered|completed|planned|done)\s+(so\s+far|already|to\s+date)\b/i, 'track-record claim'],
  [/\b(thousands|lakhs|millions)\s+of\b/i, 'unbacked magnitude'],
  [/\b(trusted\s+by|loved\s+by|rated\s+\d)/i, 'unbacked social proof'],
  [/★|⭐|\b\d(\.\d)?\s*\/\s*5\b/, 'star rating'],
  [/\b(buy\s+now|add\s+to\s+cart)\b/i, 'cart language — nothing is sold on the site'],
  [/\b(mysore|mysuru|mumbai|delhi|hyderabad|chennai|pune|kolkata)\b/i, 'second customer city — customers are Bengaluru only'],
]
const PRICE = /₹\s?[1-9][\d,]*/

const titles = new Map()
const SLUGS = app.services.map(s => `/services/${s.slug}`)
const files = new Set(walk(ROOT).map(p => '/' + relative(ROOT, p).replace(/\\/g, '/')))
const exists = href => {
  const path = href.split('#')[0].split('?')[0]
  if (!path || path === '/') return true
  if (existsSync(join(ROOT, path))) return true
  return files.has(path.replace(/\/$/, '') + '/index.html') || files.has(path + '.html')
}

for (const p of pages) {
  if (p.route === '/og') continue
  const text = wordsOf(p.html)
  const ld = (p.html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g) ?? []).join(' ')
  const legal = p.route.startsWith('/legal')
  /* Pages that quote the app's own money terms (offer caps, the refund
     ladder) may show those ₹ figures; marketing pages show none. */
  const terms = legal || ['/rewards', '/refunds', '/faq'].includes(p.route)
  for (const [re, why] of RULES) { const m = (text + ' ' + ld).match(re); if (m) fail(p.route, why, (text + ' ' + ld).slice(Math.max(0, m.index - 40), m.index + 60).trim()) }
  if (/aggregateRating|ratingValue|reviewCount/.test(ld)) fail(p.route, 'rating in structured data')
  if (!terms) { const m = text.match(PRICE); if (m) fail(p.route, 'price on a marketing page', text.slice(Math.max(0, m.index - 40), m.index + 40)) }

  const h1 = (p.html.match(/<h1[\s>]/g) ?? []).length
  if (h1 !== 1 && p.route !== '/404') fail(p.route, `${h1} <h1> elements (want 1)`)
  const title = p.html.match(/<title>([^<]*)<\/title>/)?.[1]
  if (!title) fail(p.route, 'no <title>')
  else { if (titles.has(title)) fail(p.route, `duplicate title with ${titles.get(title)}`); titles.set(title, p.route) }
  if (!/<meta name="description" content="[^"]{40,}/.test(p.html)) fail(p.route, 'missing or thin meta description')
  if (!/<html lang="en-IN"/.test(p.html)) fail(p.route, 'no lang')

  /* Every page's footer lists every service. */
  const foot = p.html.slice(p.html.lastIndexOf('<footer'))
  const missing = SLUGS.filter(s => !foot.includes(`href="${s}"`))
  if (missing.length) fail(p.route, `footer is missing ${missing.length} services`, missing.slice(0, 4).join(', '))

  for (const [, href] of p.html.matchAll(/href="(\/[^"]*)"/g)) if (!exists(href)) fail(p.route, 'broken link', href)
  for (const [, src] of p.html.matchAll(/src="(\/[^"]*)"/g)) if (!existsSync(join(ROOT, src))) fail(p.route, 'missing image', src)
  /* "Book now" is the site's hook (Mohan, 30 Nov) — and booking happens in
     the app, so every Book / Join CTA must lead to the app download: the
     smart link (/app, /partner-app) or a store, and carry data-get so a
     phone is sent straight to the download. */
  for (const [a, attrs, inner] of p.html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)) {
    const label = decode(inner.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim()
    if (!/^(book\b[^.]*\bnow\b|join as a master)/i.test(label)) continue
    const href = (attrs.match(/href="([^"]*)"/) ?? [])[1] ?? ''
    if (!/^(\/app|\/partner-app|https:\/\/(play\.google\.com|apps\.apple\.com))/.test(href) || !/data-get="(customer|partner)"/.test(attrs)) fail(p.route, `"${label.slice(0, 40)}" does not lead to the app download`, href)
  }
  /* The mark: every "Sambramo" in the page text is set as SAMBRAMO (.tm). */
  const plain = (text.match(/\bSambramo\b/g) ?? []).length
  const marked = (p.html.match(/<span class="tm">Sambramo<\/span>/g) ?? []).length
  if (plain !== marked) fail(p.route, `${plain - marked} "Sambramo" in the text not set as the SAMBRAMO mark`)
  for (const [, src] of p.html.matchAll(/<img[^>]+src="([^"]+)"/g)) if (/logo|icon|\/brand\//i.test(src)) fail(p.route, 'a logo or icon image — the site uses no logo', src)
  for (const [, href] of p.html.matchAll(/<link[^>]+rel="(?:shortcut )?icon"[^>]*href="([^"]*)"/g)) if (href !== 'data:,') fail(p.route, 'a favicon mark — the site uses no logo', href)
  if (/apple-touch-icon|mask-icon/.test(p.html)) fail(p.route, 'an app/touch icon — the site uses no logo')
  /* Inline marks: the only brand mark drawn on the site is Razorpay's, where
     a customer pays (ui/RazorpayLogo.jsx, synced). Never one of our own. */
  for (const [, label] of p.html.matchAll(/<svg[^>]*aria-label="([^"]*)"/g)) if (/sambramo/i.test(label)) fail(p.route, 'an inline SVG mark named SAMBRAMO — the site uses no logo', label)
  if (/"logo"\s*:/.test(ld)) fail(p.route, 'a logo in structured data — the site uses no logo')
  for (const [, url] of p.html.matchAll(/href="(https:\/\/play\.google\.com[^"]*)"/g)) if (!/id=com\.sambramo\.(app|partner)$/.test(decode(url))) fail(p.route, 'store link with an unexpected app id', url)
  if (legal) for (const m of text.matchAll(/\[[^\]]{2,80}\]/g)) warn(p.route, `placeholder still in the app’s policy text: ${m[0]}`)
}

/* No orange, anywhere in the built styles (HTML <style> blocks included). */
const SUNRISE = ['#ec4b55', '#e5434f', '#dc3b49', '#d42a3c', '#de3a4a', '#c8102e']
const hsl = hex => {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn
  if (!d) return [0, 0, l]
  const sat = d / (1 - Math.abs(2 * l - 1))
  const h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4
  return [(h * 60 + 360) % 360, sat, l]
}
const cssFiles = walk(ROOT).length ? readdirSync(join(ROOT, '_astro')).filter(f => f.endsWith('.css')).map(f => join(ROOT, '_astro', f)) : []
const styleText = [...cssFiles.map(f => [f, readFileSync(f, 'utf8')]), ...pages.map(p => [p.route, (p.html.match(/<style[\s\S]*?<\/style>/g) ?? []).join(' ')])]
/* One exception, by name: the app's own Home screen drawn inside the phone
   (components/app/AppHome, Mohan 1 Dec: "keep the same orange of how the
   main screen is"). Its sunrise lives only in `.app-home` rules, which are
   set aside before the scan; and .app-home may appear only inside a phone. */
const APP_HOME_RULE = /[^{}]*\.app-home\b[^{}]*\{[^{}]*\}/g
const toHex = (r, g, b) => '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(+v))).toString(16).padStart(2, '0')).join('')
for (const [where, css] of styleText) {
  const scan = css.replace(APP_HOME_RULE, ' ')
  const colours = [
    ...[...scan.matchAll(/#[0-9a-f]{6}\b/gi)].map(m => m[0].toLowerCase()),
    /* Tailwind writes its colours as rgb(r g b / a) — read those too. */
    ...[...scan.matchAll(/rgba?\(\s*(\d{1,3})[\s,]+(\d{1,3})[\s,]+(\d{1,3})/gi)].map(m => toHex(m[1], m[2], m[3])),
  ]
  for (const hex of colours) {
    const [h, sat, l] = hsl(hex)
    if (SUNRISE.includes(hex) || (h >= 12 && h <= 42 && sat >= 0.6 && l >= 0.35 && l <= 0.72)) fail(String(where), 'orange in the styles — the brand colour is the splash #5B21A8', hex)
  }
}
for (const p of pages) {
  const homes = (p.html.match(/class="[^"]*\bapp-home\b/g) ?? []).length
  if (homes > (p.html.match(/\bdata-ap\b/g) ?? []).length) fail(p.route, 'the app’s Home screen (.app-home) outside the phone — its sunrise colours are for the phone only')
}

/* Manrope only — the splash's one face. */
const FACES = new Set(['manrope', 'noto sans kannada', 'nirmala ui', 'kannada sangam mn', 'tunga', 'system-ui', '-apple-system', 'segoe ui', 'roboto', 'sans-serif', 'inherit'])
for (const [where, css] of styleText) {
  for (const [, list] of css.matchAll(/font-family:\s*([^;}]+)/gi)) {
    for (const f of list.split(',').map(x => x.trim().replace(/^['"]|['"]$/g, '').toLowerCase())) if (f && !FACES.has(f)) fail(String(where), 'a font other than the splash\'s Manrope', f)
  }
}
for (const p of pages) for (const [, href] of p.html.matchAll(/href="(https:\/\/fonts\.googleapis\.com\/css[^"]*)"/g)) if (!/family=Noto\+Sans\+Kannada/.test(decode(href))) fail(p.route, 'a web font other than Manrope', href)

/* Policies, word for word. */
const page = r => pages.find(p => p.route === r)
for (const k of app.policyList) {
  const pg = page(`/legal/${k}`)
  if (!pg) { fail(`/legal/${k}`, 'policy page missing'); continue }
  const t = norm(textOf(pg.html))
  const pol = app.policies[k]
  for (const line of [pol.title, ...pol.summary, ...pol.sections.flatMap(s => [s.h, ...s.p])]) if (!t.includes(norm(line))) fail(`/legal/${k}`, 'text differs from the app', line.slice(0, 70))
}
const pa = page('/legal/partner-agreement')
if (!pa) fail('/legal/partner-agreement', 'missing')
else {
  const t = norm(textOf(pa.html))
  for (const line of [app.partner.version, ...app.partner.rules.flatMap(r => [r.title, r.body]), ...app.partner.long.flatMap(s => [s.heading, s.text])]) if (!t.includes(norm(line))) fail('/legal/partner-agreement', 'text differs from the app', line.slice(0, 70))
}
for (const s of app.services) if (!page(`/services/${s.slug}`)) fail(`/services/${s.slug}`, 'service page missing')
for (const c of app.categories) if (!page(`/celebrations/${c.id}`)) fail(`/celebrations/${c.id}`, 'category page missing')

const n = pages.length - 1
if (fails) { console.error(`\ncheck-site: ${fails} problem(s) across ${n} pages${warns ? `, ${warns} warning(s)` : ''}`); process.exit(1) }
console.log(`check-site: ${n} pages clean — honest claims, policies identical to the app (v${app.policyVersion}, partner ${app.partner.version}), all ${app.services.length} services in every footer, no broken links${warns ? ` · ${warns} warning(s) above` : ''}`)
