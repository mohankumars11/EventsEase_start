#!/usr/bin/env node
/**
 * Does every space-saver actually work? Clicks the switches, arrows,
 * dropdowns and search boxes on a phone and a laptop and checks what shows.
 *
 *   MSYS_NO_PATHCONV=1 node scripts/check-interact.mjs
 *
 * Needs `node scripts/serve.mjs` on :4330. One Edge for all routes.
 */
import { spawn, execSync } from 'node:child_process'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const base = 'http://localhost:4330'
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(existsSync)
const sleep = ms => new Promise(r => setTimeout(r, ms))
const port = 9300 + Math.floor(Math.random() * 500)
const profile = mkdtempSync(join(tmpdir(), 'interact-'))
const edge = spawn(EDGE, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--window-size=1440,900', '--no-first-run', '--disable-gpu', '--disable-dev-shm-usage', '--renderer-process-limit=1', '--disable-extensions', 'about:blank'], { stdio: 'ignore' })
const kill = () => { try { execSync(`taskkill /PID ${edge.pid} /T /F`, { stdio: 'ignore' }) } catch { edge.kill() } try { rmSync(profile, { recursive: true, force: true }) } catch {} }
setTimeout(() => { console.error('timed out'); kill(); process.exit(2) }, 500000).unref()

let id = 0
const rpc = (ws, method, params = {}) => new Promise((res, rej) => {
  const mine = ++id
  const t = setTimeout(() => rej(new Error(`${method}: no reply`)), 40000)
  const on = ev => { const m = JSON.parse(ev.data); if (m.id !== mine) return; clearTimeout(t); ws.removeEventListener('message', on); m.error ? rej(new Error(m.error.message)) : res(m.result) }
  ws.addEventListener('message', on); ws.send(JSON.stringify({ id: mine, method, params }))
})
const ev = async (ws, expr) => {
  const r = await rpc(ws, 'Runtime.evaluate', { expression: `(async () => { ${expr} })()`, awaitPromise: true, returnByValue: true })
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text)
  return r.result.value
}

/* Each check runs in the page and returns true, or a string saying what went wrong. */
const H = `const $ = s => document.querySelector(s); const $$ = s => [...document.querySelectorAll(s)];
  const wait = ms => new Promise(r => setTimeout(r, ms)); const vis = e => !!e && e.offsetParent !== null && getComputedStyle(e).display !== 'none';`
const CHECKS = [
  ['both', '/', 'day switch shows one pane, the CTA flips it', `
    const usual = $('#moments'), ours = $('#day'), both = $('#problems')
    if (!vis(usual) || vis(ours) || vis(both)) return 'start state wrong'
    $('[data-tab-go="ours"]').click(); await wait(400)
    if (vis(usual) || !vis(ours)) return 'CTA did not flip to With SAMBRAMO'
    $('#days [data-tab="both"]').click(); await wait(300)
    return vis(both) && !vis(ours) || 'Both sides tab did not show problems'`],
  ['both', '/', 'moments rail steps forward with its arrow', `
    const r = $('.mom-rail'), t = r.querySelector('[data-rail-track]'); r.scrollIntoView(); await wait(200)
    const b = r.querySelector('[data-rail-next]'); if (b.disabled) return 'next disabled at start'
    b.click(); await wait(900); return t.scrollLeft > 50 || 'did not scroll'`],
  ['both', '/', 'day story: tapping an hour moves the row', `
    $('#days [data-tab="ours"]').click(); await wait(300)
    const rail = $('.day-rail:not([hidden])'), t = rail.querySelector('[data-rail-track]'), hrs = rail.querySelectorAll('[data-hour]')
    hrs[hrs.length - 1].click(); await wait(900)
    return (t.scrollLeft > 50 && hrs[hrs.length - 1].classList.contains('on')) || 'hour did not move/light'`],
  ['both', '/', 'features picker swaps the card', `
    const tabs = $$('.fx [data-tab]'); tabs[2].click(); await wait(300)
    const shown = $$('.fx [data-pane]').filter(vis); return (shown.length === 1 && shown[0].dataset.pane === tabs[2].dataset.tab) || 'wrong pane'`],
  ['phone', '/', 'money tabs on a phone', `
    const w = $('#money [data-tabs]'); if (!('tabsReady' in w.dataset)) return 'tabs not active on phone'
    w.querySelector('[data-tab="cancel"]').click(); await wait(300)
    return (vis($('#money [data-pane="cancel"]')) && !vis($('#money [data-pane="held"]'))) || 'cancel pane not shown'`],
  ['laptop', '/', 'money shows both halves on a laptop', `
    return (vis($('#money [data-pane="cancel"]')) && vis($('#money [data-pane="held"]')) && !vis($('#money .esc-seg'))) || 'laptop should show both, no switch'`],
  ['phone', '/', 'download band switch on a phone', `
    const d = $('#download'); d.querySelector('[data-tab="partner"]').click(); await wait(300)
    return (vis(d.querySelector('[data-pane="partner"]')) && !vis(d.querySelector('[data-pane="customer"]'))) || 'partner card not shown'`],
  ['phone', '/', 'footer columns are dropdowns on a phone', `
    const f = $$('.foot details[data-fold-phone]'); if (f.some(d => d.open)) return 'should start closed'
    f[0].querySelector('summary').click(); await wait(300); return f[0].open || 'did not open'`],
  ['laptop', '/', 'footer columns stay open on a laptop', `
    const f = $$('.foot details[data-fold-phone]'); if (!f.every(d => d.open)) return 'should be open'
    f[0].querySelector('summary').click(); await wait(300); return f[0].open || 'closed on click'`],
  ['both', '/', 'footer service families switch', `
    const fd = $('.foot-services'); fd.open = true; await wait(100)
    const tabs = $$('.svc-tabs [data-tab]'); tabs[3].click(); await wait(300)
    const shown = $$('.svc-tabs [data-pane]').filter(vis); return (shown.length === 1 && shown[0].dataset.pane === tabs[3].dataset.tab) || 'wrong family'`],
  ['both', '/celebrations', 'category chips switch, search spans all', `
    $('[data-cats] [data-tab="wedding"]').click(); await wait(300)
    if (!vis($('#wedding')) || vis($('#life'))) return 'wedding not alone'
    const q = $('[data-find]'); q.value = 'haldi'; q.dispatchEvent(new Event('input')); await wait(200)
    const shown = $$('[data-cat]').filter(vis); if (!shown.length || !/match/.test($('[data-find-n]').textContent)) return 'search showed nothing'
    q.value = ''; q.dispatchEvent(new Event('input')); await wait(300)
    return ($$('[data-cat]').filter(vis).length === 1 && vis($('#wedding'))) || 'clearing did not restore the pick'`],
  ['both', '/celebrations/wedding', 'occasion search narrows and opens', `
    const q = $('[data-occ-q]'); q.value = 'haldi'; q.dispatchEvent(new Event('input')); await wait(200)
    const rows = $$('[data-occ]').filter(vis); return (rows.length >= 1 && rows.length < 5 && rows.every(r => r.open)) || ('rows: ' + rows.length)`],
  ['both', '/celebrations/wedding#haldi-ceremony', 'arriving on #occasion opens it', `
    const d = document.getElementById('haldi-ceremony'); return (d && d.open) || 'not open'`],
  ['both', '/services', 'service family tabs', `
    const tabs = $$('.fams [data-tab]'); tabs[1].click(); await wait(300)
    const shown = $$('.fams [data-pane]').filter(vis); return (shown.length === 1 && shown[0].dataset.pane === tabs[1].dataset.tab) || 'wrong family'`],
  ['both', '/partners#join', '#join opens the How to join tab', `
    await wait(400); return (vis($('#join')) && !vis($('#how'))) || 'join pane not shown'`],
  ['phone', '/refunds', 'refund dropdown drives the answer', `
    const sel = $('[data-sit]'); if (!vis(sel.closest('label'))) return 'dropdown hidden on phone'
    sel.value = 'master'; sel.dispatchEvent(new Event('change')); await wait(300)
    return vis($('[data-a="master"]')) && !vis($('[data-a="l0"]')) || 'answer did not change'`],
  ['laptop', '/refunds', 'refund list (no dropdown) on a laptop', `
    if (vis($('[data-sit]').closest('label'))) return 'dropdown showing on laptop'
    $('input[value="day"]').click(); await wait(300); return vis($('[data-a="day"]')) || 'answer did not change'`],
  ['both', '/legal/terms', 'Open all / Close all', `
    const b = $('[data-fold-all]'); b.click(); await wait(200)
    const all = $$('.full details'); if (!all.every(d => d.open)) return 'not all open'
    b.click(); await wait(200); return all.every(d => !d.open) || 'not all closed'`],
  ['both', '/legal/partner-agreement', 'a policy section opens', `
    const d = $('.full details'); d.querySelector('summary').click(); await wait(300); return d.open || 'did not open'`],
  ['phone', '/help', 'help tabs on a phone', `
    $('[data-tab="policies"]').click(); await wait(300)
    return (vis($('[data-pane="policies"]')) && !vis($('[data-pane="hosts"]'))) || 'policies not shown'`],
  ['phone', '/how-it-works', 'steps rail swipes on a phone', `
    const r = $('.rows-rail'); r.scrollIntoView(); await wait(200); r.querySelector('[data-rail-next]').click(); await wait(900)
    return r.querySelector('[data-rail-track]').scrollLeft > 50 || 'did not move'`],
  ['laptop', '/how-it-works', 'lanes stay a table on a laptop', `
    const r = $('.rows-rail'); return ('railStatic' in r.dataset || r.hasAttribute('data-rail-static')) || 'laptop lanes should not scroll'`],
]

const results = []
try {
  await sleep(900)
  let wsu
  for (let i = 0; i < 80 && !wsu; i++) { try { wsu = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find(t => t.type === 'page')?.webSocketDebuggerUrl } catch {} if (!wsu) await sleep(250) }
  const ws = new WebSocket(wsu)
  await new Promise(r => ws.addEventListener('open', r))
  await rpc(ws, 'Page.enable'); await rpc(ws, 'Runtime.enable')
  const errors = []
  ws.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails?.exception?.description?.split('\n')[0] ?? 'exception') })
  for (const [label, W, H2, mobile] of [['phone', 390, 844, true], ['laptop', 1440, 900, false]]) {
    await rpc(ws, 'Emulation.setDeviceMetricsOverride', { width: W, height: H2, deviceScaleFactor: 1, mobile })
    for (const [who, route, name, body] of CHECKS) {
      if (who !== 'both' && who !== label) continue
      /* A fresh document every time: blank first, then wait until the new page is loaded and wired. */
      await rpc(ws, 'Page.navigate', { url: 'about:blank' }); await sleep(150)
      await rpc(ws, 'Page.navigate', { url: base + route })
      for (let k = 0; k < 60; k++) {
        await sleep(150)
        try { if (await ev(ws, `return location.href.startsWith(${JSON.stringify(base)}) && document.readyState === 'complete' && !!document.querySelector('.rail-count')?.textContent`)) break } catch {}
      }
      await sleep(400)
      let r
      try { r = await ev(ws, H + body) } catch (e) { r = 'threw: ' + e.message.split('\n')[0] }
      results.push([label, route, name, r])
      console.log(`${r === true ? 'ok  ' : 'FAIL'} ${label.padEnd(6)} ${route.padEnd(36)} ${name}${r === true ? '' : '  → ' + r}`)
    }
  }
  if (errors.length) console.log('page errors:\n  ' + [...new Set(errors)].join('\n  '))
  const bad = results.filter(r => r[3] !== true).length
  console.log(`\ncheck-interact: ${results.length - bad}/${results.length} pass`)
  process.exitCode = bad || errors.length ? 1 : 0
  ws.close()
} catch (e) { console.error(e.message); process.exitCode = 1 }
finally { kill(); await sleep(300); process.exit(process.exitCode ?? 0) }
