#!/usr/bin/env node
/**
 * How much does each page make you scroll? One Edge launch, every route,
 * phone (390x844) and laptop (1440x900). Prints the page height in SCREENS
 * and the tallest sections, so the long ones are found by number, not feel.
 *
 *   MSYS_NO_PATHCONV=1 node scripts/measure.mjs [--json out.json] [route ...]
 *
 * Static pages are light, so one browser serves all routes (the one-route
 * rule in shoot.mjs is for full-page screenshots).
 */
import { spawn, execSync } from 'node:child_process'
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const args = process.argv.slice(2)
const jsonAt = args.indexOf('--json')
const jsonOut = jsonAt === -1 ? null : args.splice(jsonAt, 2)[1]
const ROUTES = args.length ? args : ['/', '/celebrations', '/celebrations/wedding', '/services', '/services/catering', '/partners', '/how-it-works',
  '/refunds', '/rewards', '/safety', '/faq', '/invitations', '/help', '/about', '/download', '/app',
  '/legal', '/legal/terms', '/legal/privacy', '/legal/cancellation', '/legal/supply', '/legal/partner-agreement', '/404']
const base = 'http://localhost:4330'
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(existsSync)
const sleep = ms => new Promise(r => setTimeout(r, ms))
const port = 9300 + Math.floor(Math.random() * 500)
const profile = mkdtempSync(join(tmpdir(), 'measure-brand-'))
const edge = spawn(EDGE, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--window-size=1440,900',
  '--no-first-run', '--no-default-browser-check', '--disable-gpu', '--disable-dev-shm-usage', '--hide-scrollbars', '--renderer-process-limit=1', '--disable-extensions', 'about:blank'], { stdio: 'ignore' })
const kill = () => { try { execSync(`taskkill /PID ${edge.pid} /T /F`, { stdio: 'ignore' }) } catch { edge.kill() } try { rmSync(profile, { recursive: true, force: true }) } catch {} }
setTimeout(() => { console.error('measure: timed out'); kill(); process.exit(2) }, 600000).unref()

let id = 0
const rpc = (ws, method, params = {}) => new Promise((res, rej) => {
  const mine = ++id
  const t = setTimeout(() => rej(new Error(`${method}: no reply`)), 40000)
  const on = ev => { const m = JSON.parse(ev.data); if (m.id !== mine) return; clearTimeout(t); ws.removeEventListener('message', on); m.error ? rej(new Error(`${method}: ${m.error.message}`)) : res(m.result) }
  ws.addEventListener('message', on); ws.send(JSON.stringify({ id: mine, method, params }))
})
const evaluate = async (ws, expr) => {
  const r = await rpc(ws, 'Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true })
  if (r.exceptionDetails) throw new Error('eval: ' + (r.exceptionDetails.exception?.description ?? r.exceptionDetails.text))
  return r.result.value
}

/* Height of the page and of every top-level block in <main> (footer counted apart). */
const PROBE = `(async () => {
  document.documentElement.style.scrollBehavior = 'auto'
  await document.fonts.ready
  const h = document.documentElement.scrollHeight
  for (let y = 0; y < h; y += 700) { scrollTo(0, y); await new Promise(r => setTimeout(r, 40)) }
  scrollTo(0, 0); await new Promise(r => setTimeout(r, 300))
  const main = document.querySelector('main') ?? document.body
  const name = e => (e.id ? '#' + e.id : '') + (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\\s+/).filter(c => !c.startsWith('astro-')).slice(0, 2).join('.') : '') || e.tagName.toLowerCase()
  const blocks = [...main.children].map(e => ({ n: name(e), h: Math.round(e.getBoundingClientRect().height) })).filter(b => b.h > 0)
  const foot = document.querySelector('footer')
  return { h: document.documentElement.scrollHeight, vh: innerHeight, w: document.documentElement.scrollWidth, vw: innerWidth, foot: foot ? Math.round(foot.getBoundingClientRect().height) : 0, blocks }
})()`

const results = []
try {
  await sleep(900)
  let wsu
  for (let i = 0; i < 80 && !wsu; i++) { try { wsu = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find(t => t.type === 'page')?.webSocketDebuggerUrl } catch {} if (!wsu) await sleep(250) }
  if (!wsu) throw new Error('Edge never opened its debugging port')
  const ws = new WebSocket(wsu)
  await new Promise(r => ws.addEventListener('open', r))
  await rpc(ws, 'Page.enable'); await rpc(ws, 'Runtime.enable')
  for (const [label, W, H, mobile] of [['phone', 390, 844, true], ['laptop', 1440, 900, false]]) {
    await rpc(ws, 'Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile })
    for (const route of ROUTES) {
      await rpc(ws, 'Page.navigate', { url: base + route })
      await sleep(1600)
      const m = await evaluate(ws, PROBE)
      results.push({ route, label, ...m })
      const top = [...m.blocks].sort((a, b) => b.h - a.h).slice(0, 4).map(b => `${b.n} ${(b.h / H).toFixed(1)}`).join(' · ')
      console.log(`${label.padEnd(6)} ${route.padEnd(26)} ${(m.h / H).toFixed(1).padStart(5)} screens${m.w > m.vw ? '  WIDE ' + m.w : ''}   ${top}`)
    }
  }
  ws.close()
  if (jsonOut) writeFileSync(jsonOut, JSON.stringify(results, null, 1))
} catch (e) { console.error(e.message); process.exitCode = 1 }
finally { kill(); await sleep(300); process.exit(process.exitCode ?? 0) }
