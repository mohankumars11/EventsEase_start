/**
 * Serve the built site (dist/) for screenshots and link checks.
 *   node scripts/serve.mjs        → http://localhost:4330
 */
import { createServer } from 'node:http'
import { readFile, stat } from 'node:fs/promises'
import { extname, join, normalize } from 'node:path'
const ROOT = 'dist'
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.xml': 'application/xml', '.txt': 'text/plain', '.json': 'application/json' }
const port = Number(process.env.PORT ?? 4330)
createServer(async (req, res) => {
  const p = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).split(/[\\/]/).filter(x => x && x !== '..').join('/')
  let file = join(ROOT, p)
  try { if ((await stat(file)).isDirectory()) file = join(file, 'index.html') } catch { file = join(ROOT, p.replace(/\/?$/, '') + '.html') }
  try {
    const body = await readFile(file)
    res.writeHead(200, { 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream' }).end(body)
  } catch { res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' }).end(await readFile(join(ROOT, '404.html')).catch(() => 'Not found')) }
}).listen(port, () => console.log(`serving ${ROOT} on http://localhost:${port}`))
