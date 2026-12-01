#!/usr/bin/env node
/**
 * Screenshot one route through headless Edge over CDP. No Playwright here.
 *
 *   MSYS_NO_PATHCONV=1 node scripts/shoot.mjs / shots/home.png --desktop --full
 *   MSYS_NO_PATHCONV=1 node scripts/shoot.mjs / shots/home-m.png --mobile --full
 *   MSYS_NO_PATHCONV=1 node scripts/shoot.mjs / shots/demo.png --to "#try" --eval "document.querySelector('[data-go]').click()" --wait 4000
 *
 * --full stitches the whole page with reduced motion forced (a
 * scroll-driven reveal evaluated mid-capture would show half-faded
 * sections). --to / --scroll shoot one viewport, with motion.
 * --dump prints document text + checks to stdout.
 *
 * One route per launch — this is a 3.9 GB machine. Edge's helpers outlive
 * edge.kill(), so the whole tree is killed by PID at the end.
 */
import { spawn, execSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'

const [route, out, ...rest] = process.argv.slice(2)
if (!route || !out) { console.error('usage: shoot.mjs <route> <out.png> [--desktop|--mobile|--tablet] [--full] [--to sel] [--scroll y] [--eval js] [--wait ms] [--reduced] [--no-js]'); process.exit(1) }
const has = f => rest.includes(`--${f}`)
const flag = (n, d) => { const i = rest.indexOf(`--${n}`); return i === -1 ? d : rest[i + 1] }
const base = flag('base', 'http://localhost:4330')
const mobile = has('mobile')
const [W, H] = flag('size') ? flag('size').split('x').map(Number) : mobile ? [390, 844] : has('tablet') ? [820, 1180] : [1440, 900]
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(existsSync)
if (!EDGE) { console.error('Edge not found'); process.exit(1) }

const sleep = ms => new Promise(r => setTimeout(r, ms))
const port = 9300 + Math.floor(Math.random() * 500)
const profile = mkdtempSync(join(tmpdir(), 'shoot-brand-'))
const edge = spawn(EDGE, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, `--window-size=${W},${H}`,
  '--no-first-run', '--no-default-browser-check', '--disable-gpu', '--disable-dev-shm-usage', '--hide-scrollbars', '--renderer-process-limit=1', '--disable-extensions', 'about:blank'], { stdio: 'ignore' })
const kill = () => { try { execSync(`taskkill /PID ${edge.pid} /T /F`, { stdio: 'ignore' }) } catch { edge.kill() } try { rmSync(profile, { recursive: true, force: true }) } catch {} }
setTimeout(() => { console.error('shoot: timed out'); kill(); process.exit(2) }, 150000).unref()

async function wsUrl() {
  await sleep(900)
  for (let i = 0; i < 80; i++) {
    try { const p = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find(t => t.type === 'page'); if (p?.webSocketDebuggerUrl) return p.webSocketDebuggerUrl } catch {}
    await sleep(250)
  }
  throw new Error('Edge never opened its debugging port')
}
let id = 0
let done = false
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

try {
  const ws = new WebSocket(await wsUrl())
  await new Promise(r => ws.addEventListener('open', r))
  ws.addEventListener('close', () => { if (!done) { console.error('shoot: browser closed'); process.exit(3) } })
  await rpc(ws, 'Page.enable'); await rpc(ws, 'Runtime.enable')
  const errors = []
  ws.addEventListener('message', ev => { const m = JSON.parse(ev.data); if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails?.exception?.description ?? 'exception'); if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map(a => a.value ?? a.description).join(' ')) })
  await rpc(ws, 'Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: mobile ? 2 : 1, mobile })
  if (mobile) await rpc(ws, 'Emulation.setUserAgentOverride', { userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Mobile Safari/537.36' })
  if (has('reduced') || has('full')) await rpc(ws, 'Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
  if (has('no-js')) await rpc(ws, 'Emulation.setScriptExecutionDisabled', { value: true })
  await rpc(ws, 'Page.navigate', { url: base + route })
  await sleep(2500)
  if (!has('no-js')) {
    /* The site scrolls smoothly; a screenshot must not catch it mid-glide. */
    await evaluate(ws, `document.documentElement.style.scrollBehavior = 'auto'`)
    const ok = await evaluate(ws, `document.fonts.ready.then(() => document.fonts.check('800 20px Manrope'))`)
    if (!ok) console.error('shoot: WARNING Manrope did not load — measuring the fallback face')
    await evaluate(ws, `(async () => { const h = document.documentElement.scrollHeight; for (let y = 0; y < h; y += 800) { scrollTo(0, y); await new Promise(r => setTimeout(r, 50)) } scrollTo(0, 0); await new Promise(r => setTimeout(r, 200)) })()`)
    if (flag('to')) await evaluate(ws, `(() => { const e = document.querySelector(${JSON.stringify(flag('to'))}); if (!e) throw new Error('no ${flag('to')}'); scrollTo(0, e.getBoundingClientRect().top + scrollY - 72) })()`)
    else if (flag('scroll')) await evaluate(ws, `scrollTo(0, ${Number(flag('scroll'))})`)
    if (flag('eval')) await evaluate(ws, `(async () => { ${flag('eval')} })()`)
    await sleep(Number(flag('wait', 900)))
  }
  if (has('dump')) {
    const info = await evaluate(ws, `(() => ({ w: document.documentElement.scrollWidth, vw: innerWidth, h: document.documentElement.scrollHeight, title: document.title,
      wide: [...document.querySelectorAll('body *')].filter(e => { const r = e.getBoundingClientRect(); return r.right > innerWidth + 1 && getComputedStyle(e).position !== 'fixed' && !e.closest('[aria-hidden=true], .lanes, .jr-steps, .cards, .bento, .wall, .scenes') }).slice(0, 12).map(e => e.tagName + '.' + (e.className?.baseVal ?? e.className) + ' ' + Math.round(e.getBoundingClientRect().right)) }))()`)
    console.log(JSON.stringify(info, null, 1))
  }
  let fullH = 0
  mkdirSync(dirname(out), { recursive: true })
  if (has('full')) {
    await evaluate(ws, `(() => { const s = document.createElement('style'); s.textContent = '.site-head{position:relative!important}.jr-phone{position:relative!important}'; document.head.append(s) })()`)
    await sleep(300)
    fullH = Math.min(await evaluate(ws, 'document.documentElement.scrollHeight'), 32000)
    const dpr = mobile ? 2 : 1
    const tiles = []
    for (let y = 0; y < fullH; y += H) {
      const at = Math.min(y, fullH - H)
      await evaluate(ws, `scrollTo(0, ${at})`); await sleep(350)
      const t = await rpc(ws, 'Page.captureScreenshot', { format: 'png' })
      tiles.push({ input: Buffer.from(t.data, 'base64'), top: at * dpr, left: 0 })
    }
    const sharp = (await import('sharp')).default
    await sharp({ create: { width: W * dpr, height: fullH * dpr, channels: 3, background: '#fff' } }).composite(tiles).png().toFile(out)
  } else {
    const shot = await rpc(ws, 'Page.captureScreenshot', { format: 'png' })
    writeFileSync(out, Buffer.from(shot.data, 'base64'))
  }
  if (errors.length) console.error('page errors:\n  ' + errors.join('\n  '))
  console.log(`${out}  ${W}x${fullH || H}`)
  done = true; ws.close()
} catch (e) { console.error(e.message); process.exitCode = 1 }
finally { kill(); await sleep(300); process.exit(process.exitCode ?? 0) }
