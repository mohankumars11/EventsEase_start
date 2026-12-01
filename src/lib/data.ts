/**
 * Typed views over the app's data (src/data/app.json, written by
 * scripts/sync-from-app.mjs). Pages import from here, never retype.
 */
import { readdirSync } from 'node:fs'
import { join } from 'node:path'
import app from '../data/app.json'

export type Service = (typeof app.services)[number]
export type Category = (typeof app.categories)[number]
export type Occasion = Category['occasions'][number]

export const SERVICES: Service[] = app.services
export const SERVICE = Object.fromEntries(SERVICES.map(s => [s.id, s])) as Record<string, Service>
export const GROUPS = app.groups.map(g => ({ ...g, services: g.trades.map(id => SERVICE[id]).filter(Boolean) }))
export const CATEGORIES: Category[] = app.categories
export const OCCASIONS: (Occasion & { category: string })[] = CATEGORIES.flatMap(c => c.occasions.map(o => ({ ...o, category: c.id })))

/* The art the sync copied into public/art. Pages are prerendered from the
   project root, so a plain directory read is the honest list. */
const ART = new Set<string>(readdirSync(join(process.cwd(), 'public/art')).filter(f => f.endsWith('.webp')).map(f => f.slice(0, -5)))
export const hasArt = (id: string) => ART.has(id)
export const artSrc = (id: string) => `/art/${id}.webp`

/* Two services have no illustration of their own in the app yet. Rather
   than draw one, they borrow the nearest of the app's own: a restaurant
   is the food category, an event planner the wedding planner. */
const BORROW: Record<string, string> = { restaurant: 'cat-food', event_planning: 'svc-wedding_planning' }
export const serviceArt = (id: string) => (hasArt(`svc-${id}`) ? `svc-${id}` : BORROW[id] ?? 'sambu')
export const categoryArt = (id: string) => (hasArt(`cat-${id}`) ? `cat-${id}` : 'sambu')
export const occasionArt = (id: string) => (hasArt(`occ-${id}`) ? `occ-${id}` : null)

/* ── What the app's cards show (customer data/art.js) ─────────────────────
   A full illustration ('art') when the app has one; otherwise the trade's
   pictogram ('icon'), inset on the card's tone — never a blank square. */
export type CardArt = { src: string; kind: 'art' | 'icon' }
export const pictoSrc = (tradeId: string) => `/art/picto/${tradeId}.svg`
const HD = new Set<string>(readdirSync(join(process.cwd(), 'public/art/hd')).filter(f => f.endsWith('.webp')).map(f => f.slice(0, -5)))
/** The 1024 px original the app's spotlight shows large, else the card art. */
export const hdSrc = (id: string) => (HD.has(id) ? `/art/hd/${id}.webp` : artSrc(id))
export const serviceCardArt = (id: string): CardArt => (hasArt(`svc-${id}`) ? { src: artSrc(`svc-${id}`), kind: 'art' } : { src: pictoSrc(id), kind: 'icon' })
export const categoryCardArt = (c: Category): CardArt => (hasArt(`cat-${c.id}`) ? { src: artSrc(`cat-${c.id}`), kind: 'art' } : { src: pictoSrc(c.signature), kind: 'icon' })
export const occasionCardArt = (o: Occasion): CardArt => (hasArt(`occ-${o.id}`) ? { src: artSrc(`occ-${o.id}`), kind: 'art' } : { src: pictoSrc(o.sig), kind: 'icon' })
/** The Home screen's own lists and the icon row's 3D marks (screens/Home.jsx, ui/Glyph3D.jsx). */
export const HOME = app.home
export const GLYPH = app.glyphs as Record<string, string>
export const chipOf = (c: Category) => (HOME.chip as Record<string, string>)[c.id] ?? c.short

/** Occasions that ask for a service by default (must) or often. */
export function occasionsFor(serviceId: string, limit = 12) {
  const must = OCCASIONS.filter(o => o.must.includes(serviceId))
  const often = OCCASIONS.filter(o => !o.must.includes(serviceId) && o.often.includes(serviceId))
  return [...must.filter(o => o.featured), ...must.filter(o => !o.featured), ...often].slice(0, limit)
}

export const POLICY_TITLES: Record<string, string> = Object.fromEntries(app.policyList.map(k => [k, (app.policies as any)[k].title]))
export const LEGAL_LINKS = [
  ...app.policyList.map(k => ({ href: `/legal/${k}`, label: (app.policies as any)[k].title })),
  { href: '/legal/partner-agreement', label: 'Partner agreement' },
]
export { app }
