import { defineConfig } from 'astro/config'
import sitemap from '@astrojs/sitemap'
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

/* The mark, everywhere: after the build, every "Sambramo" in page TEXT is
   wrapped in <span class="tm">, which sets it as SAMBRAMO in the splash's
   weight and tracking (global.css .tm). Only text between tags is touched —
   never an attribute, a URL, an email, a <script>, <style> or <title> —
   so links, structured data and the policy text-check are unchanged. */
const KEEP = /<(script|style|title|textarea)\b[\s\S]*?<\/\1>/gi
const SLOT = /\u0000(\d+)\u0000/g
const NAME = /(?<![@./\w-])Sambramo(?![\w.-]*\.(?:com|in)\b)/g
const markBrand = () => ({
  name: 'sambramo-mark',
  hooks: {
    'astro:build:done': ({ dir }) => {
      const root = fileURLToPath(dir)
      const walk = d => readdirSync(d).flatMap(f => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : p.endsWith('.html') ? [p] : [] })
      let n = 0
      for (const file of walk(root)) {
        const html = readFileSync(file, 'utf8')
        /* Scripts, styles, the title and textareas are set aside whole first:
           a "<" inside inline code would otherwise read as a tag. */
        const kept = []
        const bare = html.replace(KEEP, m => `\u0000${kept.push(m) - 1}\u0000`)
        const out = bare
          .split(/(<[^>]+>)/g)
          .map(part => (part.startsWith('<') || !part.includes('Sambramo') ? part : part.replace(NAME, () => { n++; return '<span class="tm">Sambramo</span>' })))
          .join('')
          .replace(SLOT, (_, k) => kept[Number(k)])
        if (out !== html) writeFileSync(file, out)
      }
      console.log(`sambramo-mark: ${n} names set as the mark`)
    },
  },
})

/* A fully static site: every page is prerendered HTML, readable without
   scripts. The interactive pieces (the app walkthrough, the request
   preview, the day story, the celebration search, the Book now routing)
   are small islands of plain JS that only enhance what is already there.
   Booking itself happens in the app. */
export default defineConfig({
  site: 'https://sambramo.in',
  trailingSlash: 'ignore',
  build: { format: 'directory', inlineStylesheets: 'auto' },
  compressHTML: true,
  /* Pages are fetched the moment a finger touches a link (or a mouse hovers it), so the next page opens at once. */
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
  /* The sitemap lists each page exactly as its canonical link names it (no
     trailing slash — vercel.json redirects /about/ to /about). */
  integrations: [sitemap({ filter: page => !page.includes('/og'), serialize: item => ({ ...item, url: item.url.replace(/(.)\/$/, '$1') }) }), markBrand()],
})
