// Phone views of the site in one contact sheet: node msheet.mjs <out.png> <label|route|args>...
import { execFileSync } from 'node:child_process'
import sharp from 'sharp'
const [out, ...specs] = process.argv.slice(2)
const tiles = []
for (const [k, spec] of specs.entries()) {
  const [route, ...args] = spec.split('|')
  const file = `shots/_m${k}.png`
  execFileSync('node', ['scripts/shoot.mjs', route, file, '--mobile', ...args], { stdio: 'ignore', env: { ...process.env, MSYS_NO_PATHCONV: '1' } })
  tiles.push(file)
  await new Promise(r => setTimeout(r, 2500))
}
const W = 300, H = Math.round(844 * W / 390), gap = 14, cols = Math.min(4, tiles.length), rows = Math.ceil(tiles.length / cols)
const imgs = await Promise.all(tiles.map(f => sharp(f).resize(W, H, { fit: 'cover', position: 'top' }).toBuffer()))
await sharp({ create: { width: cols * W + (cols + 1) * gap, height: rows * H + (rows + 1) * gap, channels: 3, background: '#D9D3E6' } })
  .composite(imgs.map((b, i) => ({ input: b, left: gap + (i % cols) * (W + gap), top: gap + Math.floor(i / cols) * (H + gap) })))
  .png().toFile(out)
console.log(out, tiles.length)
