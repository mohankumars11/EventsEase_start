#!/usr/bin/env node
/**
 * Every button on a page must do something: each visible <button> needs a
 * click listener on itself or on an ancestor (delegation), or be a form
 * submit / a <summary>. Reports the ones that would do nothing when tapped.
 *
 *   MSYS_NO_PATHCONV=1 node scripts/audit-buttons.mjs / /faq /celebrations
 */
import { spawn, execSync } from 'node:child_process'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const routes = process.argv.slice(2).length ? process.argv.slice(2) : ['/']
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(existsSync)
const sleep = ms => new Promise(r => setTimeout(r, ms))
const port = 9300 + Math.floor(Math.random() * 90)
const profile = mkdtempSync(join(tmpdir(), 'audit-'))
const edge = spawn(EDGE, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--no-first-run', '--disable-gpu', '--renderer-process-limit=1', 'about:blank'], { stdio: 'ignore' })
const kill = () => { try { execSync(`taskkill /PID ${edge.pid} /T /F`, { stdio: 'ignore' }) } catch { edge.kill() } try { rmSync(profile, { recursive: true, force: true }) } catch {} }
setTimeout(() => { console.error('timed out'); kill(); process.exit(2) }, 240000).unref()
let id = 0
const rpc = (ws, method, params = {}) => new Promise((res, rej) => { const mine = ++id; const on = e => { const m = JSON.parse(e.data); if (m.id !== mine) return; ws.removeEventListener('message', on); m.error ? rej(new Error(m.error.message)) : res(m.result) }; ws.addEventListener('message', on); ws.send(JSON.stringify({ id: mine, method, params })) })
let bad = 0
try {
  await sleep(900)
  let url
  for (let i = 0; i < 80 && !url; i++) { try { url = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find(t => t.type === 'page')?.webSocketDebuggerUrl } catch {} if (!url) await sleep(250) }
  const ws = new WebSocket(url); await new Promise(r => ws.addEventListener('open', r))
  await rpc(ws, 'Runtime.enable'); await rpc(ws, 'DOM.enable')
  await rpc(ws, 'Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true })
  for (const route of routes) {
    await rpc(ws, 'Page.navigate', { url: 'http://localhost:4330' + route }); await sleep(2600)
    const { result } = await rpc(ws, 'Runtime.evaluate', { expression: `[...document.querySelectorAll('button')]` })
    const { result: list } = await rpc(ws, 'Runtime.getProperties', { objectId: result.objectId, ownProperties: true })
    let n = 0, dead = []
    for (const p of list.filter(p => /^\d+$/.test(p.name))) {
      n++
      let obj = p.value.objectId, ok = false, label = ''
      label = (await rpc(ws, 'Runtime.callFunctionOn', { objectId: obj, functionDeclaration: 'function(){return (this.getAttribute("aria-label")||this.textContent||"").trim().slice(0,40)+" ["+(this.closest("[id]")?.id||"")+"]"}', returnByValue: true })).result.value
      const formSubmit = (await rpc(ws, 'Runtime.callFunctionOn', { objectId: obj, functionDeclaration: 'function(){return !!this.form && this.type==="submit"}', returnByValue: true })).result.value
      if (formSubmit) continue
      for (let depth = 0; depth < 40 && obj && !ok; depth++) {
        const { listeners } = await rpc(ws, 'DOMDebugger.getEventListeners', { objectId: obj })
        if (listeners.some(l => ['click', 'pointerdown', 'pointerup'].includes(l.type))) ok = true
        const parent = (await rpc(ws, 'Runtime.callFunctionOn', { objectId: obj, functionDeclaration: 'function(){return this.parentNode || (this.nodeType===9 ? window : null)}' })).result
        obj = parent.objectId
      }
      if (!ok) dead.push(label)
    }
    bad += dead.length
    console.log(`${route}: ${n} buttons, ${dead.length} do nothing${dead.length ? ' — ' + dead.join(' | ') : ''}`)
  }
  ws.close()
} catch (e) { console.error(e.message); process.exitCode = 1 }
finally { kill(); await sleep(300); process.exit(process.exitCode ?? (bad ? 1 : 0)) }
