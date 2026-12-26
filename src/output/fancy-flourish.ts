/** Pen ornaments shared by every fancy sheet, as SVG measured in millimetres: scrollwork beside the title, and the seal on its lace. */
const n = (v: number): string => v.toFixed(2)

/** One scroll: a stroke that swells and curls into a bud. It starts at (x, y), heading along `turn`. */
const scroll = (x: number, y: number, r: number, turn: number, side: 1 | -1, laps = 1.35): string => {
  // The centre lies to one side of the start, so the scroll leaves the stem smoothly.
  const [cx, cy] = [x - Math.sin(turn) * r * side, y + Math.cos(turn) * r * side]
  const start = Math.atan2(y - cy, x - cx)
  const [outer, inner]: [string[], string[]] = [[], []]
  for (let i = 0; i <= 40; i++) {
    const t = i / 40
    const a = start + side * t * laps * Math.PI * 2
    const d = r * (1 - 0.8 * t)
    const w = r * (0.015 + 0.075 * Math.sin(Math.PI * Math.min(1, t * 1.15)))
    outer.push(`${n(cx + Math.cos(a) * (d + w))} ${n(cy + Math.sin(a) * (d + w))}`)
    inner.unshift(`${n(cx + Math.cos(a) * (d - w))} ${n(cy + Math.sin(a) * (d - w))}`)
  }
  const a = start + side * laps * Math.PI * 2
  return `<path d="M${outer.join('L')}L${inner.join('L')}Z"/><circle cx="${n(cx + Math.cos(a) * r * 0.2)}" cy="${n(cy + Math.sin(a) * r * 0.2)}" r="${n(r * 0.13)}"/>`
}

/** Points left; the right-hand one is its mirror image. */
export const flourish = (colour: string): string => {
  const tendril = (d: string, width: number): string => `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${width}" stroke-linecap="round"/>`
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 12" width="36mm" height="12mm"><g fill="${colour}" fill-opacity=".62" stroke-opacity=".62">`
    + tendril('M1.4 6H29', 0.16) + tendril('M34.5 3.4C32.6 4.6 31.6 6 29 6', 0.2)
    + '<path d="M0 6l1.1 -.5l.7 .5l-.7 .5z"/>'
    + scroll(26, 6, 2.1, Math.PI, 1) + scroll(29.4, 5.9, 1.5, -0.5, -1)
    + scroll(15.5, 6, 1.9, Math.PI, -1) + scroll(19.4, 6, 1.3, Math.PI, 1) + scroll(12.4, 6, 1.5, Math.PI, 1) + scroll(9.6, 6, 1.1, Math.PI, -1)
    + tendril('M23.5 6C21.6 7.9 19.2 8.8 16.8 8.2', 0.22) + tendril('M20.5 6C18.8 3.4 15.6 2.3 12.6 3.1', 0.22) + tendril('M31.6 4.9C32.4 6.6 33.6 7.4 35 7.2', 0.18)
    + '</g></svg>'
}

/** A pointed arch standing on (0, 0). */
const ogee = (w: number, h: number): string => `M${n(-w)} 0C${n(-w * 1.5)} ${n(-h * 0.62)} ${n(-w * 0.4)} ${n(-h * 0.72)} 0 ${n(-h)}C${n(w * 0.4)} ${n(-h * 0.72)} ${n(w * 1.5)} ${n(-h * 0.62)} ${n(w)} 0`
const lobe = (w: number, h: number): string => {
  let lace = [1, 0.93, 0.74, 0.68, 0.46, 0.27].map((k, i) => `<path d="${ogee(w * k, h * k)}" stroke-width="${i % 2 ? 0.16 : 0.34}"/>`).join('')
  // Scallops between the outer arches, and beads further in.
  for (const [k, count, r] of [[0.835, 19, 0.52], [0.57, 13, 0.44], [1.045, 23, 0.3]] as const) for (let i = 0; i < count; i++) {
    const t = i / (count - 1)
    const [u, side] = t < 0.5 ? [t * 2, -1] : [(1 - t) * 2, 1]
    const x = side * w * k * ((1 - u) ** 3 + 3 * (1 - u) ** 2 * u * 1.5 + 3 * (1 - u) * u * u * 0.4)
    const y = -h * k * (3 * (1 - u) ** 2 * u * 0.62 + 3 * (1 - u) * u * u * 0.72 + u ** 3)
    lace += `<circle cx="${n(x)}" cy="${n(y)}" r="${r}" stroke-width=".18"/><circle cx="${n(x)}" cy="${n(y)}" r="${n(r * 0.3)}" stroke-width=".1"/>`
  }
  return lace
}

/** The middle of its foot goes on the page's edge. It can be had as its lace or its face alone, for a drawing that passes between the two. */
export const seal = (colour: string, part: 'all' | 'lace' | 'face' = 'all'): string => {
  const [x, y, r] = [26, 34.5, 13]
  const arch = (turn: number, w: number, h: number): string => `<g transform="translate(${x} ${y}) rotate(${turn})">${lobe(w, h)}</g>`
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 52 36" width="52mm" height="36mm"><defs><radialGradient id="face" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#f1eadb"/><stop offset=".84" stop-color="#e6dcc6"/><stop offset="1" stop-color="#cfc0a0"/></radialGradient></defs>`
    + (part !== 'face' ? `<g fill="none" stroke="#a47a45" stroke-opacity=".62">${arch(-72, 6.5, 22)}${arch(72, 6.5, 22)}${arch(-38, 7.5, 22.5)}${arch(38, 7.5, 22.5)}${arch(0, 8.5, 29)}</g>` : '')
    + (part !== 'lace' ? [1.5, 0.95, 0.45].map((d) => `<circle cx="${x}" cy="${y}" r="${r + d}" fill="#2c1a0c" fill-opacity=".13"/>`).join('')
    + `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#face)"/><circle cx="${x}" cy="${y}" r="${r - 0.7}" fill="none" stroke="${colour}" stroke-opacity=".35" stroke-width=".15"/>` : '') + '</svg>'
}
