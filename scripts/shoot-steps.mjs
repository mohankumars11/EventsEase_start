#!/usr/bin/env node
/**
 * Photograph every screen of the app walkthrough (components/AppPhone)
 * from ONE page load, and lay them out as a contact sheet.
 *
 *   MSYS_NO_PATHCONV=1 node scripts/shoot-steps.mjs / shots/steps.png [--sel "#hero-phone"]
 *
 * Pauses the player, then jumps to each step (paused, every tap shows its
 * selected state) and clips the device. Needs `node scripts/serve.mjs`.
 */
import { spawn, execSync } from 'node:child_process'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import sharp from 'sharp'

const [route = '/', out = 'shots/steps.png', ...rest] = process.argv.slice(2)
const flag = (n, d) => { const i = rest.indexOf(`--${n}`); return i === -1 ? d : rest[i + 1] }
const SEL = flag('sel', '#hero-phone')
const base = flag('base', 'http://localhost:4330')
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(existsSync)
const sleep = ms => new Promise(r => setTimeout(r, ms))
const port = 9400 + Math.floor(Math.random() * 400)
const profile = mkdtempSync(join(tmpdir(), 'steps-'))
const edge = spawn(EDGE, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--window-size=1440,1000', '--no-first-run', '--disable-gpu', '--hide-scrollbars', '--renderer-process-limit=1', 'about:blank'], { stdio: 'ignore' })
const kill = () => { try { execSync(`taskkill /PID ${edge.pid} /T /F`, { stdio: 'ignore' }) } catch { edge.kill() } try { rmSync(profile, { recursive: true, force: true }) } catch {} }
setTimeout(() => { console.error('timed out'); kill(); process.exit(2) }, 180000).unref()
let id = 0
const rpc = (ws, method, params = {}) => new Promise((res, rej) => { const mine = ++id; const on = e => { const m = JSON.parse(e.data); if (m.id !== mine) return; ws.removeEventListener('message', on); m.error ? rej(new Error(m.error.message)) : res(m.result) }; ws.addEventListener('message', on); ws.send(JSON.stringify({ id: mine, method, params })) })
const ev = async (ws, expr) => (await rpc(ws, 'Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true })).result.value
try {
  await sleep(900)
  let url
  for (let i = 0; i < 80 && !url; i++) { try { url = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find(t => t.type === 'page')?.webSocketDebuggerUrl } catch {} if (!url) await sleep(250) }
  const ws = new WebSocket(url); await new Promise(r => ws.addEventListener('open', r))
  await rpc(ws, 'Page.enable'); await rpc(ws, 'Runtime.enable')
  await rpc(ws, 'Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 2, mobile: false })
  await rpc(ws, 'Page.navigate', { url: base + route }); await sleep(2600)
  await ev(ws, `document.fonts.ready`)
  await ev(ws, `(() => { document.documentElement.style.scrollBehavior = 'auto'; const r = document.querySelector('${SEL}'); scrollTo(0, r.getBoundingClientRect().top + scrollY - 40); })()`)
  await sleep(600)
  await ev(ws, `(() => { const r = document.querySelector('${SEL}'); if (!r.classList.contains('paused')) r.querySelector('[data-play]').click() })()`)
  const n = await ev(ws, `document.querySelectorAll('${SEL} [data-seg]').length`)
  const tiles = []
  for (let k = 0; k < n; k++) {
    await ev(ws, `document.querySelectorAll('${SEL} [data-seg]')[${k}].click()`)
    await sleep(1800)
    const box = await ev(ws, `(() => { const r = document.querySelector('${SEL} .ap-device').getBoundingClientRect(); return { x: r.left + scrollX, y: r.top + scrollY, width: r.width, height: r.height } })()`)
    const shot = await rpc(ws, 'Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { ...box, scale: 1 } })
    tiles.push(Buffer.from(shot.data, 'base64'))
  }
  const meta = await sharp(tiles[0]).metadata()
  const cols = 5, w = meta.width, h = meta.height, gap = 24
  const rows = Math.ceil(tiles.length / cols)
  await sharp({ create: { width: cols * w + (cols + 1) * gap, height: rows * h + (rows + 1) * gap, channels: 3, background: '#EEE9F6' } })
    .composite(tiles.map((t, k) => ({ input: t, left: gap + (k % cols) * (w + gap), top: gap + Math.floor(k / cols) * (h + gap) })))
    .png().toFile(out)
  console.log(`${out}  ${tiles.length} steps`)
  ws.close()
} catch (e) { console.error(e.message); process.exitCode = 1 }
finally { kill(); await sleep(300); process.exit(process.exitCode ?? 0) }
