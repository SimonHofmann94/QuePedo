// Illustrated country map for "Qué visitar": same hand-styled look as the
// overview map, rendered on the server as plain SVG.
//
// Shapes and the projection come from map/countries/<id>.json (built by
// scripts/build-culture-country-maps.mjs). Sight pins come from editable
// content, so they're projected here, then nudged apart so none overlap.
// Taps are handled by <SelectableMap>, which reads `data-pin`.

import { Compass } from "./illustrations"
import { FAMILY } from "./families"

export interface CountryMapSight {
  name: string
  emoji: string
  lat: number
  lng: number
}

interface CountryGeo {
  w: number
  h: number
  projection: { k: number; tx: number; ty: number }
  d: string
  neighbours: string
  labels: { name: string; at: [number, number] }[]
  free: { tl: boolean; tr: boolean; bl: boolean; br: boolean }
}

const IDS = new Set([
  "mx", "gt", "sv", "hn", "ni", "cr", "pa", "cu", "do", "pr", "co",
  "ve", "ec", "pe", "bo", "cl", "ar", "py", "uy", "es", "gq",
])

const v = (token: string) => `var(--${token})`
const INK = v("ink-700")

const PIN_R = 22
const GAP = 5

function project(geo: CountryGeo, lng: number, lat: number): [number, number] {
  const { k, tx, ty } = geo.projection
  const rad = Math.PI / 180
  return [tx + k * lng * rad, ty - k * Math.log(Math.tan(Math.PI / 4 + (lat * rad) / 2))]
}

/**
 * Pushes overlapping pins apart (a few rounds of pairwise repulsion with a
 * weak pull back to the true spot), keeping them inside the frame.
 * Deterministic, so server and any re-render agree.
 */
function spreadPins(anchors: [number, number][], w: number, h: number): [number, number][] {
  const pos = anchors.map(([x, y]) => [x, y] as [number, number])
  const min = PIN_R * 2 + GAP
  const lo = PIN_R + 4
  for (let round = 0; round < 160; round++) {
    let moved = false
    for (let i = 0; i < pos.length; i++) {
      for (let j = i + 1; j < pos.length; j++) {
        let dx = pos[j][0] - pos[i][0]
        let dy = pos[j][1] - pos[i][1]
        let dist = Math.hypot(dx, dy)
        if (dist >= min) continue
        if (dist < 0.01) {
          // identical spots: split along a fixed diagonal per pair
          dx = 1
          dy = (j - i) % 2 ? 1 : -1
          dist = Math.SQRT2
        }
        const push = (min - dist) / 2
        const ux = dx / dist
        const uy = dy / dist
        pos[i][0] -= ux * push
        pos[i][1] -= uy * push
        pos[j][0] += ux * push
        pos[j][1] += uy * push
        moved = true
      }
    }
    for (let i = 0; i < pos.length; i++) {
      pos[i][0] += (anchors[i][0] - pos[i][0]) * 0.02
      pos[i][1] += (anchors[i][1] - pos[i][1]) * 0.02
      pos[i][0] = Math.min(w - lo, Math.max(lo, pos[i][0]))
      pos[i][1] = Math.min(h - lo, Math.max(lo, pos[i][1]))
    }
    if (!moved) break
  }
  return pos
}

const STYLE = `
.smap [data-pin] { cursor: pointer; -webkit-tap-highlight-color: transparent; }
.smap .smap-face { fill: white; transition: fill .15s ease; }
.smap .smap-tag { display: none; }
@media (hover: hover) { .smap [data-pin]:hover .smap-face { fill: var(--maiz-100); } }
`

export async function CountryMap({ countryId, sights }: { countryId: string; sights: CountryMapSight[] }) {
  const id = countryId.toLowerCase()
  if (!IDS.has(id)) return null
  const geo = (await import(`./countries/${id}.json`)).default as CountryGeo
  const { w, h } = geo
  const fam = FAMILY[id] ?? "chili"

  const inside = (p: [number, number]) => p[0] >= 0 && p[0] <= w && p[1] >= 0 && p[1] <= h
  const projected = sights.map((s) => project(geo, s.lng, s.lat))
  const onMap = sights.map((s, i) => ({ s, i, at: projected[i] })).filter((p) => inside(p.at))
  // Far-flung sights (Rapa Nui, Galápagos, Canarias…) go on a "lejos" card.
  const away = sights.map((s, i) => ({ s, i })).filter((_, i) => !inside(projected[i]))

  const spread = spreadPins(onMap.map((p) => p.at), w, h - (away.length ? 70 : 0))

  const compassAt: [number, number] | null = geo.free.br
    ? [w - 50, h - 46]
    : geo.free.bl
      ? [50, h - 46]
      : geo.free.tr
        ? [w - 50, 56]
        : geo.free.tl
          ? [50, 56]
          : null

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="smap block h-auto w-full select-none" role="group" aria-label="Mapa de lugares">
      <style>{STYLE}</style>
      <defs>
        <pattern id="smap-waves" width="56" height="34" patternUnits="userSpaceOnUse">
          <path d="M4 10 q5 -5 10 0 t10 0" fill="none" stroke={v("cielo-300")} strokeWidth="1.5" strokeLinecap="round" />
          <path d="M32 27 q5 -5 10 0 t10 0" fill="none" stroke={v("cielo-300")} strokeWidth="1.5" strokeLinecap="round" />
        </pattern>
        <pattern id="smap-dots" width="7" height="7" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="0.9" fill={v("masa-400")} />
        </pattern>
      </defs>

      {/* Sea */}
      <rect width={w} height={h} fill={v("cielo-100")} />
      <rect width={w} height={h} fill="url(#smap-waves)" opacity={0.7} />

      {/* Land shadow */}
      <g transform="translate(0 5)" fill={INK}>
        {geo.neighbours ? <path d={geo.neighbours} /> : null}
        <path d={geo.d} />
      </g>

      {/* Neighbours: dotted paper, labelled */}
      {geo.neighbours ? (
        <>
          <path d={geo.neighbours} fill={v("masa-100")} stroke={INK} strokeWidth={1.5} strokeLinejoin="round" />
          <path d={geo.neighbours} fill="url(#smap-dots)" />
        </>
      ) : null}
      {geo.labels.map((l) => (
        <text key={l.name} x={l.at[0]} y={l.at[1]} textAnchor="middle" fontSize={16} className="font-marker" fill={v("masa-500")}>
          {l.name}
        </text>
      ))}

      {/* The country itself */}
      <path d={geo.d} fill={v(`${fam}-200`)} stroke={INK} strokeWidth={2} strokeLinejoin="round" />

      {compassAt ? <Compass x={compassAt[0]} y={compassAt[1]} /> : null}

      {/* Leader lines + true spots for pins that had to move */}
      {onMap.map((p, n) => {
        const [x, y] = spread[n]
        if (Math.hypot(x - p.at[0], y - p.at[1]) < 6) return null
        return (
          <g key={`l${p.i}`}>
            <line x1={x} y1={y} x2={p.at[0]} y2={p.at[1]} stroke={INK} strokeWidth={1.5} strokeDasharray="3 3" />
            <circle cx={p.at[0]} cy={p.at[1]} r={3} fill={INK} />
          </g>
        )
      })}

      {/* Pins */}
      {onMap.map((p, n) => (
        <SightPin key={p.i} index={p.i} at={spread[n]} sight={p.s} />
      ))}

      {away.length ? <AwayCard h={h} items={away} /> : null}

      {/* Name tags last, so the selected one is never hidden under a pin */}
      {onMap.map((p, n) => (
        <NameTag key={p.i} index={p.i} at={spread[n]} name={p.s.name} w={w} />
      ))}
      {away.map((p, n) => (
        <NameTag key={p.i} index={p.i} at={awayPinAt(h, n)} name={p.s.name} w={w} above />
      ))}
    </svg>
  )
}

function SightPin({ index, at, sight }: { index: number; at: [number, number]; sight: CountryMapSight }) {
  const [x, y] = at
  return (
    <g data-pin={index} role="button" tabIndex={0} aria-label={sight.name}>
      <circle cx={x} cy={y} r={PIN_R + 6} fill="transparent" />
      <circle cx={x} cy={y + 3.5} r={PIN_R} fill={INK} />
      <circle className="smap-face" cx={x} cy={y} r={PIN_R} stroke={INK} strokeWidth={2} />
      <text x={x} y={y + 1} fontSize={22} textAnchor="middle" dominantBaseline="central">
        {sight.emoji}
      </text>
    </g>
  )
}

function NameTag({ index, at, name, w, above }: { index: number; at: [number, number]; name: string; w: number; above?: boolean }) {
  const [x, y] = at
  const tagW = Math.min(w - 16, Math.max(60, name.length * 10.2 + 26))
  // keep the tag inside the frame
  const tagX = Math.min(w - 8 - tagW, Math.max(8, x - tagW / 2))
  const tagY = above ? y - PIN_R - 38 : y + PIN_R + 7
  return (
    <g className="smap-tag" data-tag={index} transform={`translate(${tagX}, ${tagY})`} pointerEvents="none">
      <rect y={3} width={tagW} height={30} rx={15} fill={INK} />
      <rect width={tagW} height={30} rx={15} fill="white" stroke={INK} strokeWidth={2} />
      <text x={tagW / 2} y={16} fontSize={15} textAnchor="middle" dominantBaseline="central" className="font-marker" fill={INK}>
        {name}
      </text>
    </g>
  )
}

const AWAY_X = 14
const AWAY_LABEL_W = 70
/** Where the n-th pin on the "lejos" card sits, in map coordinates. */
function awayPinAt(h: number, n: number): [number, number] {
  return [AWAY_X + AWAY_LABEL_W + PIN_R + n * (PIN_R * 2 + 8), h - 62 + 27]
}

/** A little postcard in the corner for sights that fall outside the frame. */
function AwayCard({ h, items }: { h: number; items: { s: CountryMapSight; i: number }[] }) {
  const cardW = AWAY_LABEL_W + items.length * (PIN_R * 2 + 8) + 4
  const y = h - 62
  return (
    <g>
      <rect x={AWAY_X} y={y + 4} width={cardW} height={54} rx={12} fill={INK} />
      <rect x={AWAY_X} y={y} width={cardW} height={54} rx={12} fill="white" stroke={INK} strokeWidth={2} />
      <text x={AWAY_X + 12} y={y + 24} fontSize={11} fontWeight={700} letterSpacing={1} className="font-mono" fill={v("ink-500")}>
        LEJOS
      </text>
      <text x={AWAY_X + 12} y={y + 40} fontSize={11} fontWeight={700} className="font-mono" fill={v("ink-400")}>
        ✈ ✈
      </text>
      {items.map((p, n) => (
        <SightPin key={p.i} index={p.i} at={awayPinAt(h, n)} sight={p.s} />
      ))}
    </g>
  )
}
