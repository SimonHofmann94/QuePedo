// The painted board under the grammar journey path.
//
// Pure + deterministic (seeded): server and every re-render draw the same
// board. Returns SVG markup as a string because it is hundreds of static
// shapes with no interaction; the clickable path is JSX on top (JourneyMap).
//
// Biomes are reusable building blocks: each stop picks the landscape of its
// real sight, and the ground colour blends from stop to stop. All colours come
// from the design tokens (mixed where the illustration needs an in-between).
import type { JourneyBiome } from "@chingon/shared"

export const MAP_W = 390
export const STOP_H = 620
export const MAP_TOP = 40

const v = (t: string) => `var(--${t})`
const mix = (a: string, b: string, pct: number) => `color-mix(in srgb, ${v(a)} ${pct}%, ${v(b)})`
const INK = v("ink-700")
const L = `stroke="${INK}" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"`

/** Illustration palette, all derived from tokens. */
const C = {
  mountain: mix("chili-300", "masa-500", 45),
  volcano: mix("masa-500", "chili-300", 70),
  cliff: mix("chili-500", "masa-300", 70),
  crack: mix("chili-800", "masa-600", 60),
  trunk: v("masa-600"),
  pine: v("jade-600"),
  agave: mix("jade-300", "cielo-300", 60),
  nopal: v("jade-400"),
  jungle: v("jade-500"),
  jungleDark: v("jade-600"),
  bush: mix("jade-300", "maiz-300", 70),
  scrubTree: mix("jade-400", "maiz-400", 70),
  willow: mix("jade-300", "maiz-200", 60),
  rock: v("masa-400"),
  pool: v("cielo-300"),
  water: v("cielo-200"),
  river: v("cielo-300"),
  sea: mix("cielo-400", "jade-300", 55),
  limestone: v("masa-50"),
}

export const GROUND: Record<JourneyBiome, string> = {
  canyon: mix("chili-200", "masa-300", 55),
  colonial: mix("maiz-200", "masa-200", 45),
  highland: mix("masa-300", "maiz-100", 60),
  city: v("masa-200"),
  canals: mix("jade-100", "masa-200", 70),
  valley: mix("maiz-200", "jade-200", 55),
  cliffs: mix("masa-300", "masa-100", 60),
  jungle: mix("jade-200", "jade-300", 70),
  scrub: mix("jade-100", "maiz-200", 65),
  beach: mix("maiz-100", "masa-200", 70),
}

type Rand = () => number

function rng(seed: number): Rand {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const g = (x: number, y: number, s: number, body: string, extra = "") =>
  `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${s.toFixed(2)})" ${L} ${extra}>${body}</g>`

// ---------- props (each drawn around its bottom-centre) ----------

type Prop = (x: number, y: number, s: number, r: Rand) => string

const PROPS: Record<string, Prop> = {
  mountain: (x, y, s, r) => g(x, y, s, `<path d="M-34 0 L-6 -46 L2 -36 L10 -50 L36 0 Z" fill="${C.mountain}"/>
    <path d="M-6 -46 L-2 -20 L-12 0" fill="none" stroke-width="1" opacity=".5"/>
    ${r() > 0.5 ? `<path d="M-13 -35 L-6 -46 L2 -36 L10 -50 L17 -38 L11 -34 L6 -38 L1 -31 L-5 -37 Z" fill="white"/>` : ""}`),
  volcano: (x, y, s) => g(x, y, s, `<path d="M-40 0 L-10 -50 L10 -50 L40 0 Z" fill="${C.volcano}"/>
    <path d="M-15 -42 L-10 -50 L10 -50 L15 -42 L8 -38 L3 -43 L-3 -38 L-9 -43 Z" fill="white"/>
    <path d="M-2 -54 q-8 -6 -2 -12 q4 -6 12 -4 q8 -6 12 2" fill="${v("ink-100")}" stroke-width="1.2"/>`),
  cliff: (x, y, s) => g(x, y, s, `<path d="M-26 0 L-24 -22 L-14 -26 L-12 -38 L8 -40 L12 -26 L24 -22 L26 0 Z" fill="${C.cliff}"/>
    <path d="M-24 -12 H24 M-13 -26 H12" fill="none" stroke-width="1" opacity=".6"/>`),
  pine: (x, y, s) => g(x, y, s, `<rect x="-2" y="-7" width="4" height="7" fill="${C.trunk}"/>
    <path d="M0 -36 L-11 -16 L-6 -16 L-13 -6 L13 -6 L6 -16 L11 -16 Z" fill="${C.pine}"/>`),
  cactus: (x, y, s) => g(x, y, s, `<path d="M-4 0 V-28 a4 4 0 0 1 8 0 V0 Z" fill="${v("jade-400")}"/>
    <path d="M-4 -12 H-9 a3 3 0 0 1 -3 -3 V-21 a2.5 2.5 0 0 1 5 0 V-17 H-4" fill="${v("jade-400")}"/>
    <path d="M4 -16 H9 a3 3 0 0 0 3 -3 V-24 a2.5 2.5 0 0 0 -5 0 V-21 H4" fill="${v("jade-400")}"/>
    <circle cx="0" cy="-32" r="2.4" fill="${v("rosa-400")}" stroke-width="1"/>`),
  agave: (x, y, s) => g(x, y, s, `<path d="M0 0 L-14 -12 L-4 -3 Z"/><path d="M0 0 L14 -12 L4 -3 Z"/><path d="M0 0 L-8 -20 L-1 -2 Z"/><path d="M0 0 L8 -20 L1 -2 Z"/><path d="M0 0 L0 -24 L2 -2 Z"/>`, `fill="${C.agave}"`),
  nopal: (x, y, s) => g(x, y, s, `<ellipse cx="0" cy="-9" rx="6" ry="9"/><ellipse cx="-7" cy="-20" rx="5" ry="7"/><ellipse cx="6" cy="-22" rx="5" ry="7"/>
    <circle cx="6" cy="-30" r="2" fill="${v("rosa-400")}" stroke-width="1"/>`, `fill="${C.nopal}"`),
  palm: (x, y, s) => g(x, y, s, `<path d="M-1 0 C 0 -10 3 -20 1 -30 L4 -30 C 6 -20 3 -10 3 0 Z" fill="${v("maiz-500")}"/>
    <path d="M2.5 -30 C -6 -38 -14 -34 -17 -28 C -10 -31 -4 -30 2.5 -30 Z" fill="${v("jade-400")}"/>
    <path d="M2.5 -30 C 10 -39 18 -35 20 -28 C 13 -32 8 -31 2.5 -30 Z" fill="${v("jade-400")}"/>
    <path d="M2.5 -30 C -2 -40 4 -45 10 -43 C 5 -40 3 -35 2.5 -30 Z" fill="${v("jade-500")}"/>`),
  jungleTree: (x, y, s, r) => g(x, y, s, `<rect x="-2.5" y="-12" width="5" height="12" fill="${C.trunk}"/>
    <path d="M-16 -14 a10 10 0 0 1 6 -16 a11 11 0 0 1 20 0 a10 10 0 0 1 6 16 Z" fill="${r() > 0.5 ? C.jungle : C.jungleDark}"/>`),
  scrubTree: (x, y, s) => g(x, y, s, `<rect x="-2" y="-10" width="4" height="10" fill="${C.trunk}"/>
    <path d="M-13 -11 a8 8 0 0 1 5 -12 a9 9 0 0 1 16 0 a8 8 0 0 1 5 12 Z" fill="${C.scrubTree}"/>`),
  bush: (x, y, s) => g(x, y, s, `<path d="M-10 0 a6 6 0 0 1 2 -9 a7 7 0 0 1 13 0 a6 6 0 0 1 5 9 Z" fill="${C.bush}"/>`),
  willow: (x, y, s) => g(x, y, s, `<rect x="-2" y="-14" width="4" height="14" fill="${C.trunk}"/>
    <path d="M-14 -4 Q-16 -26 0 -32 Q16 -26 14 -4 Q8 -12 4 -4 Q0 -12 -4 -4 Q-8 -12 -14 -4 Z" fill="${C.willow}"/>`),
  houses: (x, y, s, r) => {
    const cols = ["chili-300", "maiz-300", "rosa-300", "cielo-300", "jacaranda-300", "jade-300"]
    let body = ""
    for (let i = 0; i < 3; i++) {
      const c = cols[Math.floor(r() * cols.length)]
      const h = 12 + Math.floor(r() * 10)
      const bx = -18 + i * 12
      body += `<rect x="${bx}" y="${-h}" width="12" height="${h}" fill="${v(c)}"/><rect x="${bx + 4}" y="${-h + 4}" width="3.5" height="4" fill="white" stroke-width="1"/>`
    }
    return g(x, y, s, body)
  },
  church: (x, y, s) => g(x, y, s, `<rect x="-14" y="-20" width="28" height="20" fill="${v("maiz-200")}"/>
    <rect x="-20" y="-32" width="8" height="32" fill="${v("maiz-300")}"/><rect x="12" y="-32" width="8" height="32" fill="${v("maiz-300")}"/>
    <path d="M-20 -32 L-16 -38 L-12 -32 M12 -32 L16 -38 L20 -32" fill="${v("chili-300")}"/>
    <path d="M-8 -20 a8 8 0 0 1 16 0 Z" fill="${v("cielo-300")}"/><path d="M-3 0 V-9 a3 3 0 0 1 6 0 V0" fill="${v("masa-600")}"/>`),
  pyramid: (x, y, s) => g(x, y, s, `<path d="M-20 0 L-15 -6 L-11 -6 L-7 -12 L-3.5 -12 L-3.5 -18 L3.5 -18 L3.5 -12 L7 -12 L11 -6 L15 -6 L20 0 Z" fill="${v("maiz-200")}"/>
    <path d="M-3.5 -18 V-24 H3.5 V-18" fill="${v("chili-400")}"/>`),
  boat: (x, y, s) => g(x, y, s, `<path d="M-16 -4 H16 L12 2 H-12 Z" fill="${v("jade-400")}"/><rect x="-10" y="-12" width="20" height="8" fill="${v("rosa-300")}"/>
    <path d="M-12 -12 H12" stroke="${v("chili-500")}" stroke-width="3"/>`),
  pools: (x, y, s) => g(x, y, s, `<path d="M-28 0 L-22 -30 L22 -34 L30 0 Z" fill="${C.limestone}"/>
    <ellipse cx="-8" cy="-26" rx="9" ry="3" fill="${C.pool}"/><ellipse cx="9" cy="-28" rx="7" ry="2.5" fill="${C.pool}"/>
    <path d="M-20 -14 q4 4 8 0 q4 4 8 0 q4 4 8 0 q4 4 8 0" fill="none" stroke-width="1" opacity=".5"/>`),
  rock: (x, y, s) => g(x, y, s, `<path d="M-8 0 L-6 -7 L1 -10 L8 -5 L9 0 Z" fill="${C.rock}"/>`),
}

const BIG = new Set(["mountain", "volcano", "cliff", "pools"])

/** What grows around each kind of stop: [prop, count, scale]. */
const BIOME_PROPS: Record<JourneyBiome, [string, number, number][]> = {
  canyon: [["cliff", 7, 1.1], ["pine", 8, 1], ["rock", 6, 1.2], ["mountain", 2, 1.2]],
  colonial: [["houses", 9, 1], ["church", 2, 1.1], ["cactus", 3, 0.9], ["bush", 5, 1]],
  highland: [["volcano", 2, 1.3], ["agave", 9, 1], ["nopal", 5, 1], ["pyramid", 1, 1.2], ["rock", 4, 1]],
  city: [["houses", 12, 1], ["church", 3, 1], ["bush", 6, 0.9]],
  canals: [["willow", 10, 1], ["bush", 6, 1]],
  valley: [["mountain", 5, 1.1], ["agave", 8, 1], ["cactus", 4, 1], ["church", 1, 0.9]],
  cliffs: [["mountain", 4, 1.2], ["pools", 2, 1.2], ["pine", 5, 0.9], ["agave", 4, 1]],
  jungle: [["jungleTree", 22, 1.1], ["bush", 6, 1]],
  scrub: [["bush", 16, 1], ["pyramid", 1, 1], ["scrubTree", 5, 0.9]],
  beach: [["palm", 12, 1.1], ["bush", 3, 0.9]],
}

// ---------- path geometry (shared with JourneyMap) ----------

export type Pt = [number, number]

export function stopPoint(i: number): Pt {
  return [i % 2 === 0 ? 112 : 278, MAP_TOP + i * STOP_H + STOP_H * 0.62]
}
export const START: Pt = [MAP_W / 2, 0]

/** Point on the S-curve between two stops. */
export function bez(p0: Pt, p1: Pt, t: number): Pt {
  const c1: Pt = [p0[0], p0[1] + STOP_H * 0.5]
  const c2: Pt = [p1[0], p1[1] - STOP_H * 0.5]
  const u = 1 - t
  return [
    u ** 3 * p0[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t ** 3 * p1[0],
    u ** 3 * p0[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t ** 3 * p1[1],
  ]
}
export const segPath = (p0: Pt, p1: Pt) =>
  `M${p0[0]},${p0[1]} C${p0[0]},${p0[1] + STOP_H * 0.5} ${p1[0]},${p1[1] - STOP_H * 0.5} ${p1[0]},${p1[1]}`

export function segments(n: number): [Pt, Pt][] {
  return Array.from({ length: n }, (_, i) => [i === 0 ? START : stopPoint(i - 1), stopPoint(i)] as [Pt, Pt])
}

export function mapHeight(n: number): number {
  return MAP_TOP + n * STOP_H + 40
}

// ---------- the board ----------

const cache = new Map<string, string>()

/** The whole painted board for a list of biomes (one per stop). */
export function landscapeSvg(biomes: JourneyBiome[]): string {
  const id = biomes.join(",")
  const hit = cache.get(id)
  if (hit) return hit

  const n = biomes.length
  const total = mapHeight(n)
  const segs = segments(n)
  const stops = biomes.map((_, i) => stopPoint(i))
  const pathPts = segs.flatMap(([a, b]) => Array.from({ length: 40 }, (_, k) => bez(a, b, k / 39)))
  const top = (i: number) => MAP_TOP + i * STOP_H

  // Ground: one vertical gradient through every stop's biome colour.
  let out = `<defs><linearGradient id="journey-ground" x1="0" y1="0" x2="0" y2="${total}" gradientUnits="userSpaceOnUse">
    <stop offset="0" style="stop-color:${GROUND[biomes[0]]}"/>
    ${biomes.map((b, i) => `<stop offset="${((top(i) + STOP_H / 2) / total).toFixed(3)}" style="stop-color:${GROUND[b]}"/>`).join("")}
    <stop offset="1" style="stop-color:${GROUND[biomes[n - 1]]}"/></linearGradient></defs>
    <rect width="${MAP_W}" height="${total}" fill="url(#journey-ground)"/>`

  const r = rng(7)
  for (let i = 0; i < Math.round(total / 70); i++) {
    out += `<ellipse cx="${(r() * MAP_W).toFixed(0)}" cy="${(r() * total).toFixed(0)}" rx="${(30 + r() * 50).toFixed(0)}" ry="${(10 + r() * 16).toFixed(0)}" fill="${INK}" opacity="0.035"/>`
  }

  // Big features that belong under the props.
  const props: [string, number, number, number, Rand][] = []
  biomes.forEach((b, i) => {
    const y0 = top(i)
    if (b === "canyon") {
      out += `<path d="M300 ${y0 - 40} L280 ${y0 + 60} L320 ${y0 + 150} L290 ${y0 + 260} L330 ${y0 + 360} L310 ${y0 + 470} L340 ${y0 + 560} L360 ${y0 + 560} L330 ${y0 + 470} L352 ${y0 + 360} L318 ${y0 + 260} L346 ${y0 + 150} L304 ${y0 + 60} L322 ${y0 - 40} Z" fill="${C.crack}" ${L}/>`
    }
    if (b === "canals") {
      for (let k = 0; k < 3; k++) {
        const yy = y0 + 110 + k * 170
        out += `<path d="M-10 ${yy} C 100 ${yy - 30} 260 ${yy + 30} 400 ${yy - 10} L400 ${yy + 16} C 260 ${yy + 56} 100 ${yy - 4} -10 ${yy + 26} Z" fill="${C.water}" ${L}/>`
        props.push(["boat", 60 + k * 120, yy + 14, 1, r])
      }
    }
    if (b === "jungle") {
      out += `<path d="M-10 ${y0 + 80} C 120 ${y0 + 160} 40 ${y0 + 300} 200 ${y0 + 360} S 330 ${y0 + 520} 400 ${y0 + 560} L400 ${y0 + 580} C 320 ${y0 + 540} 300 ${y0 + 390} 190 ${y0 + 380} S 100 ${y0 + 180} -10 ${y0 + 104} Z" fill="${C.river}" ${L}/>`
    }
    if (b === "scrub") {
      for (const [x, y] of [[300, y0 + 180], [70, y0 + 420]]) {
        out += `<ellipse cx="${x}" cy="${y}" rx="26" ry="15" fill="${C.rock}" ${L}/><ellipse cx="${x}" cy="${y + 2}" rx="19" ry="10" fill="${v("cielo-400")}" ${L}/>`
      }
    }
    if (b === "beach") {
      out += `<path d="M400 ${y0 - 20} C 340 ${y0 + 120} 380 ${y0 + 300} 300 ${y0 + 480} S 250 ${y0 + 700} 200 ${total} L400 ${total} Z" fill="${C.sea}" ${L}/>`
      for (let k = 0; k < 12; k++) {
        out += `<path d="M${330 + (k % 3) * 18} ${y0 + 140 + k * 50} q5 -4 10 0 q5 -4 10 0" fill="none" stroke="white" stroke-width="2" stroke-linecap="round"/>`
      }
    }
  })

  // Scatter props, keeping the path, the stickers and their labels clear.
  const placed: Pt[] = []
  const free = (x: number, y: number, d: number) =>
    pathPts.every(([px, py]) => Math.hypot(px - x, py - (y - 10)) > d) &&
    stops.every(([px, py]) => Math.hypot(px - x, py - y) > 95 && !(Math.abs(px - x) < 115 && y > py + 30 && y < py + 135)) &&
    placed.every(([qx, qy]) => Math.hypot(qx - x, qy - y) > 28)
  biomes.forEach((b, i) => {
    const rr = rng(100 + i)
    for (const [kind, count, sc] of BIOME_PROPS[b]) {
      let made = 0
      let tries = 0
      while (made < count && tries++ < 400) {
        const x = 18 + rr() * (MAP_W - 36)
        const y = top(i) + 20 + rr() * (STOP_H - 20)
        if (b === "beach" && x > 260) continue
        if (b === "canyon" && x > 270 && x < 360) continue
        if (!free(x, y, BIG.has(kind) ? 62 : 40)) continue
        placed.push([x, y])
        props.push([kind, x, y, sc * (0.85 + rr() * 0.3), rr])
        made++
      }
    }
  })
  props.sort((a, b) => a[2] - b[2])
  for (const [kind, x, y, s, rr] of props) {
    out += `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${(14 * s).toFixed(1)}" ry="${(3 * s).toFixed(1)}" fill="${INK}" opacity=".12"/>`
    out += PROPS[kind](x, y, s, rr)
  }

  cache.set(id, out)
  return out
}
