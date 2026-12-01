// Slice a tall screenshot into chunks for review: node scripts/sheet.mjs in.png prefix [step] [width]
import sharp from 'sharp'
const [inp, pre, step = 2400, w = 760] = process.argv.slice(2)
const m = await sharp(inp).metadata()
const n = Math.ceil(m.height / step)
for (let i = 0; i < n; i++) { const top = i * step; await sharp(inp).extract({ left: 0, top, width: m.width, height: Math.min(+step, m.height - top) }).resize({ width: +w }).toFile(`${pre}-${i}.png`) }
console.log(m.height, n)
