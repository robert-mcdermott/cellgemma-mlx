// A reproducible stipple illustration. Shapes and positions are decorative.
import { PNG } from 'pngjs'
import { writeFileSync } from 'node:fs'
const width = 1200,
  height = 1120
const image = new PNG({ width, height })
const { sin, cos, abs, sqrt, max, min } = Math
let seed = 571
const rand = () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296

function dot(x, y, r, c, a) {
  for (let i = Math.ceil(x - r); i <= x + r; i++)
    for (let j = Math.ceil(y - r); j <= y + r; j++) {
      if (i < 0 || i >= width || j < 0 || j >= height) continue
      const alpha = min(1, r - Math.hypot(i - x, j - y)) * a
      if (alpha <= 0) continue
      const k = (j * width + i) * 4,
        data = image.data,
        prev = (data[k + 3] / 255) * (1 - alpha)
      for (let n = 0; n < 3; n++) data[k + n] = (data[k + n] * prev + c[n] * alpha) / (prev + alpha)
      data[k + 3] = 255 * (prev + alpha)
    }
}
const sea = [
  [0, 47, 60],
  [0, 109, 116],
  [41, 161, 154],
  [142, 211, 188],
]
const fire = [
  [117, 36, 29],
  [218, 65, 30],
  [251, 105, 50],
  [255, 176, 103],
]
function shell(cx, cy, rx, ry, angle, palette, count, opacity, rough, offset = 0) {
  const co = cos(angle),
    si = sin(angle)
  for (let i = 0; i < count; i++) {
    const z = (2 * i) / count - 1,
      theta = rand() * Math.PI * 2
    const x = cos(theta) * sqrt(1 - z * z),
      y = sin(theta) * sqrt(1 - z * z)
    const u = x + 0.16 * sin(y * 5 + z * 3) + offset,
      v = y + 0.15 * sin(z * 4 + x * 5),
      w = z + 0.11 * cos(5 * x + 3 * y)
    const ridge = sin(13 * u + 5 * v) * cos(11 * v + 9 * w) + 0.37 * sin(25 * w + 21 * u)
    const r =
      1 +
      rough *
        (0.078 * sin(5 * x + 3 * y + 3 * z) +
          0.055 * cos(5 * y - 4 * z) +
          0.066 * ridge +
          0.018 * sin(39 * u + 13 * v) * cos(34 * w) +
          0.007 * sin(72 * v + 32 * w))
    const px = r * x * rx,
      py = r * y * ry
    const shade = 0.43 - 0.25 * y - 0.18 * x + 0.15 * z + 0.24 * ridge + 0.38 * (rand() - 0.5)
    const color = palette[max(0, min(3, Math.floor(shade * 4)))]
    dot(cx + px * co - py * si, cy + px * si + py * co, 1.05 + rand() * 1.9, color, opacity)
  }
}
shell(590, 560, 486, 411, -0.51, sea, 200000, 0.82, 1)
shell(590, 560, 453, 383, -0.51, sea, 48000, 0.57, 0.93)
for (let i = 0; i < 85; i++) {
  const t = rand() * 6.28,
    r = sqrt(rand()) * 346
  const size = 6 + rand() ** 3 * 34
  shell(
    603 + cos(t) * r,
    553 + sin(t) * r,
    size,
    size * 0.68,
    rand() * 6,
    i % 12 ? sea : fire,
    size ** 2,
    0.71,
    0.9,
    i,
  )
}
shell(575, 551, 200, 174, -0.38, fire, 77000, 0.94, 0.78, 6)
shell(546, 581, 68, 53, -0.22, [fire[0], fire[0], fire[1], fire[2]], 5000, 0.58, 0.85)
shell(590, 560, 486, 411, -0.51, sea, 24500, 0.49, 1)
for (let i = 0; i < 1350; i++) {
  const a = rand() * 6.28,
    r = rand() ** 0.36
  dot(
    600 + 570 * r * cos(a),
    560 + 521 * r * sin(a),
    1 + rand() ** 6 * 6,
    i % 6 ? sea[1] : fire[1],
    rand(),
  )
}
writeFileSync(new URL('./assets/cell.png', import.meta.url), PNG.sync.write(image))
