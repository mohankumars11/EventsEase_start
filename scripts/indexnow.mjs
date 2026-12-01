#!/usr/bin/env node
/**
 * Tell the IndexNow search engines (Bing, Yandex, Seznam, Naver…) that the
 * site's pages are new or changed, so they crawl them now instead of
 * whenever they next pass by. Google does not take IndexNow — for Google,
 * the sitemap is submitted once in Search Console.
 *
 *   node scripts/indexnow.mjs            # every page in the live sitemap
 *   node scripts/indexnow.mjs /services  # just these paths
 *
 * The key is the 32-hex file in public/ (served at https://sambramo.in/<key>.txt);
 * IndexNow checks that file to know the ping really comes from the site owner.
 */
import { readdirSync, readFileSync } from 'node:fs'
const HOST = 'sambramo.in'
const keyFile = readdirSync('public').find(f => /^[0-9a-f]{32}\.txt$/.test(f))
if (!keyFile) { console.error('no IndexNow key file in public/'); process.exit(1) }
const key = readFileSync(`public/${keyFile}`, 'utf8').trim()
const live = await fetch(`https://${HOST}/${keyFile}`)
if (!live.ok || (await live.text()).trim() !== key) { console.error(`https://${HOST}/${keyFile} does not serve the key yet — deploy first`); process.exit(1) }
let urls = process.argv.slice(2).map(p => `https://${HOST}${p}`)
if (!urls.length) {
  const sm = await (await fetch(`https://${HOST}/sitemap-0.xml`)).text()
  urls = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1])
}
const r = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST', headers: { 'content-type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ host: HOST, key, keyLocation: `https://${HOST}/${keyFile}`, urlList: urls }),
})
console.log(`IndexNow: ${urls.length} URLs → HTTP ${r.status}${r.status === 200 || r.status === 202 ? ' (accepted)' : ' ' + (await r.text()).slice(0, 200)}`)
process.exit(r.status === 200 || r.status === 202 ? 0 : 1)
