#!/usr/bin/env node
/**
 * Prove where "Book now" / "Join as a master" take a visitor, per device:
 *
 *   MSYS_NO_PATHCONV=1 node scripts/probe-book.mjs <route> <selector> <android|iphone|desktop>
 *
 * Clicks the selector and reports the URL the page ended up on — or, if it
 * stayed, whether the app chooser opened and at which step.
 */
import { spawn, execSync } from 'node:child_process'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const [route = '/', sel = '[data-book]', dev = 'android'] = process.argv.slice(2)
const UA = {
  android: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Mobile Safari/537.36',
  iphone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1',
  desktop: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36',
}[dev]
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(existsSync)
const sleep = ms => new Promise(r => setTimeout(r, ms))
const port = 9800 + Math.floor(Math.random() * 150)
const profile = mkdtempSync(join(tmpdir(), 'probe-'))
const edge = spawn(EDGE, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--no-first-run', '--disable-gpu', 'about:blank'], { stdio: 'ignore' })
const kill = () => { try { execSync(`taskkill /PID ${edge.pid} /T /F`, { stdio: 'ignore' }) } catch { edge.kill() } try { rmSync(profile, { recursive: true, force: true }) } catch {} }
setTimeout(() => { console.error('timed out'); kill(); process.exit(2) }, 60000).unref()
let id = 0
const rpc = (ws, method, params = {}) => new Promise((res, rej) => { const mine = ++id; const t = setTimeout(() => rej(new Error(method + ' no reply')), 15000); const on = e => { const m = JSON.parse(e.data); if (m.id !== mine) return; clearTimeout(t); ws.removeEventListener('message', on); m.error ? rej(new Error(m.error.message)) : res(m.result) }; ws.addEventListener('message', on); ws.send(JSON.stringify({ id: mine, method, params })) })
try {
  await sleep(900)
  let url
  for (let i = 0; i < 80 && !url; i++) { try { url = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find(t => t.type === 'page')?.webSocketDebuggerUrl } catch {} if (!url) await sleep(250) }
  const ws = new WebSocket(url); await new Promise(r => ws.addEventListener('open', r))
  await rpc(ws, 'Page.enable'); await rpc(ws, 'Network.enable')
  const nav = []
  ws.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.method === 'Page.frameRequestedNavigation') nav.push(m.params.url); if (m.method === 'Network.requestWillBeSent' && m.params.type === 'Document') nav.push(m.params.request.url) })
  await rpc(ws, 'Network.setUserAgentOverride', { userAgent: UA, platform: dev === 'iphone' ? 'iPhone' : dev === 'android' ? 'Linux armv8l' : 'Win32' })
  if (dev !== 'desktop') await rpc(ws, 'Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 })
  await rpc(ws, 'Page.navigate', { url: 'http://localhost:4330' + route }); await sleep(2500)
  /* Block the hop to the store so the probe can read where it was headed. */
  await rpc(ws, 'Network.setBlockedURLs', { urls: ['*play.google.com*', '*apps.apple.com*'] })
  const before = nav.length
  await rpc(ws, 'Runtime.evaluate', { expression: `document.querySelector(${JSON.stringify(sel)}).click()` })
  await sleep(2000)
  const went = nav.slice(before).filter(u => !u.startsWith('http://localhost:4330' + route))
  const r = await rpc(ws, 'Runtime.evaluate', { returnByValue: true, expression: `(() => { const d = document.querySelector('[data-chooser]'); const step = d && [...d.querySelectorAll('[data-ch]')].find(x => !x.hidden); return { at: location.href, dialog: !!(d && d.open), step: step?.dataset.ch ?? null, label: document.querySelector('[data-status]')?.textContent?.trim() ?? null } })()` })
  console.log(JSON.stringify({ device: dev, clicked: sel, navigatedTo: went, ...r.result.value }, null, 1))
} catch (e) { console.error(e.message); process.exitCode = 1 }
finally { kill(); await sleep(300); process.exit(process.exitCode ?? 0) }
