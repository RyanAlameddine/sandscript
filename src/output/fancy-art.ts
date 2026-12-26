/** Draws the fancy sheets' backgrounds: aged paper, torn along a cloth binding. The drawings are in fancy-foliage.ts. */
import { dice } from './fancy-dice'
import type { FancyTheme } from './fancy-themes'
import type { PageSize } from '@shared/types'

type Pen = OffscreenCanvasRenderingContext2D
/** Dots per millimetre: 200 to the inch, enough for a soft texture. */
const MM = 200 / 25.4
/** This matches fancy.typ. */
const SIDEBAR = 14 * MM
const SIZES: Record<PageSize, [number, number]> = { A4: [210, 297], Letter: [215.9, 279.4] }

const sheet = (w: number, h: number): [OffscreenCanvas, Pen] => {
  const canvas = new OffscreenCanvas(Math.round(w), Math.round(h))
  return [canvas, canvas.getContext('2d', { willReadFrequently: true })!]
}

/** Smooth random values from 0 to 1. */
const clouds = (seed: number) => {
  const roll = dice(seed)
  const grid = Float32Array.from({ length: 4096 }, roll)
  const at = (x: number, y: number): number => grid[((y & 63) << 6) | (x & 63)]
  const one = (x: number, y: number): number => {
    const [i, j] = [Math.floor(x), Math.floor(y)]
    let [u, v] = [x - i, y - j]
    u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v)
    return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v
  }
  return (x: number, y: number): number => (one(x, y) * 8 + one(x * 2.1, y * 2.1) * 4 + one(x * 4.3, y * 4.3) * 2 + one(x * 8.7, y * 8.7)) / 15
}

type Shade = [number, number, number]
/** Stains the paper: blotches all over, darker towards the edges. `stain` says how much of each colour is taken away. */
const age = (g: Pen, w: number, h: number, seed: number, stain: Shade): void => {
  const noise = clouds(seed)
  // It changes slowly, so a sixth of the dots is plenty.
  const [small, s] = sheet(w / 6, h / 6)
  const image = s.createImageData(small.width, small.height)
  for (let y = 0, i = 0; y < small.height; y++) for (let x = 0; x < small.width; x++, i += 4) {
    const [px, py] = [x * 6, y * 6]
    const near = Math.min(px, py, w - px, h - py)
    const corner = Math.hypot(Math.min(px, w - px) / w, Math.min(py, h - py) / h)
    const patch = noise(px / 130 + 3, py / 130)
    const amount = Math.min(1, Math.exp(-near / (22 + patch * 130)) * 0.92 + Math.max(0, 0.34 - corner) * 1.5 + Math.max(0, patch - 0.52) * 0.6)
    image.data.set([255 * (1 - amount * stain[0]), 255 * (1 - amount * stain[1]), 255 * (1 - amount * stain[2]), 255], i)
  }
  s.putImageData(image, 0, 0)
  g.save(); g.globalCompositeOperation = 'multiply'; g.imageSmoothingQuality = 'high'; g.drawImage(small, 0, 0, w, h); g.restore()
}

/** Scorches the rim: brown, then nearly black in uneven bites, with flecks of soot further in. */
const scorch = (g: Pen, w: number, h: number, seed: number, strength: number): void => {
  const noise = clouds(seed)
  const roll = dice(seed)
  const reach = 130
  for (const [left, top, wide, tall] of [[0, 0, w, reach], [0, h - reach, w, reach], [0, reach, reach, h - 2 * reach], [w - reach, reach, reach, h - 2 * reach]]) {
    const image = g.getImageData(left, top, wide, tall)
    for (let j = 0, i = 0; j < tall; j++) for (let k = 0; k < wide; k++, i += 4) {
      const [x, y] = [left + k, top + j]
      const near = Math.min(x, y, w - 1 - x, h - 1 - y)
      if (near >= reach) continue
      const fade = 1 - near / reach
      const patch = noise(x / 70 + 9, y / 70)
      const grain = noise(x / 5, y / 5 + 3)
      const rim = strength * Math.exp(-near / (6 + Math.max(0, patch - 0.25) * 62)) * (0.62 + grain * 0.62) * fade
      const soot = grain > 0.7 && noise(x / 26, y / 26 + 40) > 0.5 ? strength * fade * fade * (grain - 0.7) * 2.4 : 0
      const dark = Math.min(0.94, rim * 0.9 + soot)
      image.data[i] *= 1 - dark * 0.84
      image.data[i + 1] *= 1 - dark * 0.9
      image.data[i + 2] *= 1 - dark * 0.93
    }
    g.putImageData(image, left, top)
  }
  // Specks of age over the whole sheet.
  for (let i = 0; i < 260 * strength; i++) {
    g.fillStyle = `rgba(74,50,30,${(0.1 + roll() * 0.28).toFixed(2)})`
    g.beginPath(); g.arc(roll() * w, roll() * h, 0.6 + roll() ** 4 * 3, 0, 7); g.fill()
  }
}

/** A curl that tightens inwards, thick in the middle, with a bud at its heart and leaves on its back. */
const curl = (g: Pen, x: number, y: number, r: number, turn: number, side: 1 | -1): void => {
  const points: [number, number, number][] = []
  for (let i = 0; i <= 44; i++) {
    const t = i / 44
    const a = turn + side * t * Math.PI * 3.1
    const d = r * (1 - t) ** 0.85 * 0.97 + r * 0.06
    points.push([x + Math.cos(a) * d, y + Math.sin(a) * d, r * 0.13 * Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.1)) + r * 0.025])
  }
  g.beginPath()
  points.forEach(([px, py, w], i) => {
    const [qx, qy] = points[Math.min(points.length - 1, i + 1)]
    const [ox, oy] = points[Math.max(0, i - 1)]
    const l = Math.hypot(qx - ox, qy - oy) || 1
    g.lineTo(px - ((qy - oy) / l) * w, py + ((qx - ox) / l) * w)
  })
  for (let i = points.length - 1; i >= 0; i--) {
    const [px, py, w] = points[i]
    const [qx, qy] = points[Math.min(points.length - 1, i + 1)]
    const [ox, oy] = points[Math.max(0, i - 1)]
    const l = Math.hypot(qx - ox, qy - oy) || 1
    g.lineTo(px + ((qy - oy) / l) * w, py - ((qx - ox) / l) * w)
  }
  g.fill()
  const [ex, ey] = points[points.length - 1]
  g.beginPath(); g.arc(ex, ey, r * 0.13, 0, 7); g.fill()
  for (const i of [3, 9, 15]) {
    const [px, py] = points[i]
    const a = Math.atan2(py - y, px - x) - side * 0.75
    const l = r * 0.42
    g.beginPath(); g.moveTo(px, py)
    g.quadraticCurveTo(px + Math.cos(a - 0.6) * l * 0.7, py + Math.sin(a - 0.6) * l * 0.7, px + Math.cos(a) * l, py + Math.sin(a) * l)
    g.quadraticCurveTo(px + Math.cos(a + 0.6) * l * 0.5, py + Math.sin(a + 0.6) * l * 0.5, px, py)
    g.fill()
  }
}

/** Cloth with a pattern barely darker than itself: scrollwork, or ripples of sand. */
const cloth = (w: number, h: number, { binding }: FancyTheme): OffscreenCanvas => {
  const [canvas, g] = sheet(w, h)
  const roll = dice(7)
  g.fillStyle = binding.cloth; g.fillRect(0, 0, w, h)
  g.fillStyle = g.strokeStyle = binding.pattern
  if (binding.weave === 'scrolls') {
    // Curls packed as tightly as they fit, largest first.
    const curls: [number, number, number][] = []
    for (const r of [26, 19, 14, 9, 6]) for (let tries = 0; tries < 2200; tries++) {
      const [x, y] = [roll() * (w + 30) - 15, roll() * (h + 30) - 15]
      if (curls.every(([a, b, c]) => Math.hypot(a - x, b - y) > (c + r) * 0.86)) curls.push([x, y, r])
    }
    for (const [x, y, r] of curls) curl(g, x, y, r, roll() * 6.3, roll() > 0.5 ? 1 : -1)
  } else {
    const drift = clouds(17)
    for (let y = -40; y < h + 40; y += 9) {
      g.beginPath()
      for (let x = -4; x <= w + 4; x += 4) g.lineTo(x, y + Math.sin(x / 19 + drift(3, y / 90) * 9) * 5 + (drift(x / 34, y / 55) - 0.5) * 34)
      g.lineWidth = 2 + drift(9, y / 30) * 3.4; g.stroke()
    }
  }
  const noise = clouds(3)
  const image = g.getImageData(0, 0, canvas.width, canvas.height)
  for (let y = 0, i = 0; y < canvas.height; y++) for (let x = 0; x < canvas.width; x++, i += 4) {
    // Darker towards the foot, as on the printed ones.
    const worn = (1.15 - (y / canvas.height) * 0.62) * (0.55 + noise(x / 42, y / 42) * 0.8) + (roll() - 0.5) * 0.24
    const inner = Math.min(1, 0.72 + (x / canvas.width) * 0.5)
    for (let c = 0; c < 3; c++) image.data[i + c] *= worn * inner
  }
  g.putImageData(image, 0, 0)
  return canvas
}

const jpeg = async (canvas: OffscreenCanvas): Promise<Uint8Array> => new Uint8Array(await (await canvas.convertToBlob({ type: 'image/jpeg', quality: 0.86 })).arrayBuffer())

/** `parchment` is the Script Tool's own paper; without it the page is a plain cream. */
export const drawFancy = async (page: 'player' | 'paper', size: PageSize, theme: FancyTheme, parchment: Blob | null): Promise<Uint8Array> => {
  const [w, h] = SIZES[size].map((mm) => Math.round(mm * MM))
  const texture = parchment && await createImageBitmap(parchment)
  const [canvas, g] = sheet(w, h)
  g.fillStyle = '#f3ecdb'; g.fillRect(0, 0, w, h)
  if (texture) g.drawImage(texture, 0, 0, w, h)
  g.globalCompositeOperation = 'multiply'; g.fillStyle = theme.paper; g.fillRect(0, 0, w, h)
  g.globalCompositeOperation = 'source-over'
  // The other sheets print grey headings right by the edge, so theirs stays light.
  age(g, w, h, page === 'player' ? 21 : 33, page === 'player' ? theme.stain : theme.stain.map((v) => v * 0.42) as Shade)
  scorch(g, w, h, page === 'player' ? 5 : 8, page === 'player' ? 1 : 0.16)
  if (page === 'paper') return jpeg(canvas)

  // The paper's torn edge, over the binding: long straight stretches with a chunk missing here and there.
  const rough = clouds(91)
  const roll = dice(37)
  const steps: number[] = []
  for (let y = 0, at = 0; y <= h; y += 2) {
    if (roll() < 0.011) at = (roll() - 0.4) * 17
    steps.push(at)
  }
  const edge = (y: number, shift = 0): number => SIDEBAR - 2 + steps[Math.min(steps.length - 1, y >> 1)] + (rough(2, y / 60) - 0.5) * 8 + (rough(7, y / 7 + shift) - 0.5) * 6
  const border = new Path2D()
  for (let y = 0; y <= h; y += 2) border.lineTo(edge(y), y)
  for (let y = h - (h % 2); y >= 0; y -= 2) border.lineTo(edge(y) + 5 + rough(4, y / 24 + 9) * 9, y)
  border.closePath()
  g.fillStyle = 'rgba(150,112,58,.62)'; g.fill(border)
  const torn = new Path2D()
  torn.moveTo(0, 0)
  for (let y = 0; y <= h; y += 2) torn.lineTo(edge(y), y)
  torn.lineTo(0, h); torn.closePath()
  g.save(); g.clip(torn)
  g.drawImage(cloth(SIDEBAR + 18, h, theme), 0, 0)
  const line = new Path2D()
  for (let y = 0; y <= h; y += 2) line.lineTo(edge(y), y)
  g.shadowColor = 'rgba(0,0,0,.95)'; g.shadowBlur = 13; g.strokeStyle = 'rgba(12,3,2,.85)'; g.lineWidth = 3; g.stroke(line); g.restore()
  g.strokeStyle = 'rgba(238,220,180,.75)'; g.lineWidth = 1.4; g.stroke(line)
  return jpeg(canvas)
}
