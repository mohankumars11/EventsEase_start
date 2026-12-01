#!/usr/bin/env node
/**
 * Every page in the sitemap, and every internal link on those pages, must
 * answer 200 on the LIVE site (redirect rules only exist there — the local
 * preview never runs them).
 *
 *   node scripts/check-live-links.mjs [https://sambramo.vercel.app]
 */
const host = (process.argv[2] ?? 'https://sambramo.vercel.app').replace(/\/$/, '')
const get = async (u, redirect = 'manual') => { for (let i = 0; i < 3; i++) { try { return await fetch(u, { redirect }) } catch { await new Promise(r => setTimeout(r, 800)) } } return { status: 0, text: async () => '' } }
const sm = await (await get(`${host}/sitemap-0.xml`, 'follow')).text()
const pages = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => new URL(m[1]).pathname)
const links = new Map()
const bad = []
for (const p of pages) {
  const r = await get(host + p)
  if (r.status !== 200) { bad.push(`${p} → ${r.status}`); continue }
  const html = await r.text()
  for (const m of html.matchAll(/href="(\/[^"#?]*)/g)) if (!links.has(m[1])) links.set(m[1], p)
}
for (const [href, from] of links) {
  if (/\.(png|webp|svg|jpg|xml|txt|css|js|woff2?)$/.test(href)) continue
  const r = await get(host + href)
  if (r.status !== 200) bad.push(`${href} → ${r.status}${r.headers?.get?.('location') ? ' ' + r.headers.get('location') : ''} (linked from ${from})`)
}
console.log(`${pages.length} sitemap pages, ${links.size} internal links checked on ${host}`)
if (bad.length) { console.log('NOT 200:\n  ' + bad.join('\n  ')); process.exit(1) }
console.log('all 200')
