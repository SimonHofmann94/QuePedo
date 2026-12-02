// Illustrated culture map: hand-styled inline SVG, rendered on the server.
//
// No map library and no client JS for the drawing itself — the shapes are
// pre-projected by scripts/build-culture-map.mjs. Interactivity (tap →
// select) is added by <MapSelection>, which wraps this and reads the
// `data-country` attribute of whatever was tapped.

import type { CSSProperties, ReactNode } from "react"
import { AMERICAS, BACKDROP, DECOR, GUINEA, MAP_H, MAP_W, NEIGHBOUR_LABELS, SPAIN } from "./geo.generated"
import {
  Cactus,
  Compass,
  CoffeeCup,
  Mountains,
  Palm,
  Pyramid,
  Sun,
  Whale,
} from "./illustrations"

export interface MapCountry {
  /** Lowercase ISO-2 id. */
  id: string
  flag: string
  /** Spanish name — the label on the map. */
  nameEs: string
}

type Family = "chili" | "rosa" | "jade" | "cielo" | "maiz" | "jacaranda"

// Neighbours never share a family, so every border reads.
const FAMILY: Record<string, Family> = {
  mx: "chili", gt: "jade", sv: "cielo", hn: "maiz", ni: "jacaranda", cr: "rosa",
  pa: "maiz", cu: "cielo", do: "rosa", pr: "jade", co: "maiz", ve: "rosa",
  ec: "jacaranda", pe: "chili", bo: "jade", cl: "cielo", ar: "jacaranda",
  py: "maiz", uy: "rosa", es: "chili", gq: "jade",
}

// Where each flag pin sits. Big countries get it on their centroid; the
// small Central American and Caribbean ones are fanned out to sea with a
// leader line, so every pin is a comfortable tap target on a phone.
const PIN: Record<string, [number, number]> = {
  mx: [96, 118], gt: [126, 196], sv: [144, 236], hn: [196, 146], ni: [172, 270],
  cr: [205, 292], pa: [244, 256], cu: [238, 124], do: [296, 146], pr: [348, 172],
  co: [280, 244], ve: [338, 226], ec: [252, 300], pe: [280, 342], bo: [340, 392],
  py: [376, 440], cl: [258, 528], ar: [334, 532], uy: [398, 500],
}

const v = (token: string) => `var(--${token})`
const INK = v("ink-700")

// Postcards for the two countries outside the Americas.
const POSTCARD = {
  es: { x: 432, y: 40, rotate: 4, shape: SPAIN, label: "ESPAÑA" },
  gq: { x: 456, y: 556, rotate: -4, shape: GUINEA, label: "GUINEA ECUATORIAL" },
} as const

function familyVars(id: string): CSSProperties {
  const f = FAMILY[id] ?? "chili"
  return {
    ["--c-fill" as string]: v(`${f}-200`),
    ["--c-on" as string]: v(`${f}-400`),
    ["--c-ink" as string]: v(`${f}-700`),
  }
}

function Pin({ id, at, anchor, country }: { id: string; at: [number, number]; anchor?: [number, number]; country: MapCountry }) {
  const [x, y] = at
  const tagW = Math.max(56, country.nameEs.length * 9 + 22)
  return (
    <g className="cmap-pin" data-country={id} style={familyVars(id)}>
      {anchor ? (
        <>
          <line x1={x} y1={y} x2={anchor[0]} y2={anchor[1]} stroke={INK} strokeWidth={1.5} strokeDasharray="3 3" />
          <circle cx={anchor[0]} cy={anchor[1]} r={3} fill={INK} />
        </>
      ) : null}
      {/* invisible, finger-sized hit area */}
      <circle cx={x} cy={y} r={27} fill="transparent" />
      <g className="cmap-pin-body">
        <circle cx={x} cy={y + 3.5} r={18} fill={INK} />
        <circle className="cmap-pin-face" cx={x} cy={y} r={18} stroke={INK} strokeWidth={2} />
        <text x={x} y={y + 1} fontSize={19} textAnchor="middle" dominantBaseline="central">
          {country.flag}
        </text>
      </g>
      <g className="cmap-tag" transform={`translate(${x - tagW / 2}, ${y + 25})`}>
        <rect y={3} width={tagW} height={28} rx={14} fill={INK} />
        <rect width={tagW} height={28} rx={14} fill="white" stroke={INK} strokeWidth={2} />
        <text x={tagW / 2} y={15} fontSize={15} textAnchor="middle" dominantBaseline="central" className="font-marker" fill={INK}>
          {country.nameEs}
        </text>
      </g>
    </g>
  )
}

function Postcard({ id, country }: { id: "es" | "gq"; country: MapCountry }) {
  const p = POSTCARD[id]
  const { w, h, d, c, backdrop } = p.shape
  const pad = 8
  return (
    <g transform={`translate(${p.x}, ${p.y}) rotate(${p.rotate} ${w / 2} ${h / 2})`}>
      {/* card + chunky shadow */}
      <rect x={-pad} y={-pad + 5} width={w + pad * 2} height={h + pad * 2 + 18} rx={10} fill={INK} />
      <rect x={-pad} y={-pad} width={w + pad * 2} height={h + pad * 2 + 18} rx={10} fill="white" stroke={INK} strokeWidth={2} />
      <rect width={w} height={h} rx={4} fill={v("cielo-100")} />
      <path d={backdrop} fill={v("masa-100")} stroke={INK} strokeWidth={1} />
      <g className="cmap-country" data-country={id} style={familyVars(id)} tabIndex={0} role="button" aria-label={country.nameEs}>
        <path className="shape" d={d} stroke={INK} strokeWidth={1.5} strokeLinejoin="round" />
      </g>
      <text x={w / 2} y={h + 15} textAnchor="middle" fontSize={p.label.length > 10 ? 8 : 10} letterSpacing={p.label.length > 10 ? 0.5 : 1.5} fontWeight={700} className="font-mono" fill={v("ink-500")}>
        {p.label}
      </text>
      <Pin id={id} at={[c[0], c[1]]} country={country} />
    </g>
  )
}

const STYLE = `
.cmap [data-country] { cursor: pointer; -webkit-tap-highlight-color: transparent; }
.cmap .shape { fill: var(--c-fill); transition: fill .15s ease, transform .15s ease; }
.cmap .cmap-pin-face { fill: white; transition: fill .15s ease; }
.cmap .cmap-pin-body { transition: transform .15s ease; }
.cmap .cmap-tag { display: none; }
@media (hover: hover) {
  .cmap .cmap-country:hover .shape { fill: var(--c-on); }
  .cmap .cmap-pin:hover .cmap-pin-face { fill: var(--c-fill); }
}
.cmap .cmap-country:focus-visible .shape { fill: var(--c-on); outline: none; }
`

function SeaLabel({ at, children, size = 17, rotate = 0 }: { at: [number, number]; children: ReactNode; size?: number; rotate?: number }) {
  return (
    <text
      x={at[0]}
      y={at[1]}
      transform={rotate ? `rotate(${rotate} ${at[0]} ${at[1]})` : undefined}
      textAnchor="middle"
      fontSize={size}
      className="font-marker"
      fill={v("cielo-500")}
      opacity={0.75}
    >
      {children}
    </text>
  )
}

export function IllustratedMap({ countries }: { countries: MapCountry[] }) {
  const byId = new Map(countries.map((c) => [c.id, c]))
  const americas = Object.entries(AMERICAS).filter(([id]) => byId.has(id))
  const d = DECOR

  return (
    <svg
      viewBox={`0 0 ${MAP_W} ${MAP_H}`}
      className="cmap block h-auto w-full select-none"
      role="group"
      aria-label="Mapa de los países hispanohablantes"
    >
      <style>{STYLE}</style>
      <defs>
        <pattern id="cmap-waves" width="56" height="34" patternUnits="userSpaceOnUse">
          <path d="M4 10 q5 -5 10 0 t10 0" fill="none" stroke={v("cielo-300")} strokeWidth="1.5" strokeLinecap="round" />
          <path d="M32 27 q5 -5 10 0 t10 0" fill="none" stroke={v("cielo-300")} strokeWidth="1.5" strokeLinecap="round" />
        </pattern>
        <pattern id="cmap-dots" width="7" height="7" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="0.9" fill={v("masa-400")} />
        </pattern>
      </defs>

      {/* Sea */}
      <rect width={MAP_W} height={MAP_H} fill={v("cielo-100")} />
      <rect width={MAP_W} height={MAP_H} fill="url(#cmap-waves)" opacity={0.7} />

      <SeaLabel at={d.pacific} size={20} rotate={-12}>Océano Pacífico</SeaLabel>
      <SeaLabel at={[515, 512]} size={18} rotate={-38}>Océano Atlántico</SeaLabel>
      <SeaLabel at={d.caribbean} size={13}>Mar Caribe</SeaLabel>

      <Whale x={92} y={500} />
      <Compass x={78} y={612} />

      {/* Land shadow: the whole coastline again, dropped 5px, in ink */}
      <g transform="translate(0 5)" fill={INK}>
        <path d={BACKDROP} />
        {americas.map(([id, c]) => <path key={id} d={c.d} />)}
      </g>

      {/* Neighbours that don't speak Spanish: inert, dotted paper */}
      <path d={BACKDROP} fill={v("masa-100")} stroke={INK} strokeWidth={1.5} strokeLinejoin="round" />
      <path d={BACKDROP} fill="url(#cmap-dots)" />
      {NEIGHBOUR_LABELS.map((l) => (
        <text key={l.name} x={l.at[0]} y={l.at[1]} textAnchor="middle" fontSize={15} className="font-marker" fill={v("masa-500")}>
          {l.name}
        </text>
      ))}

      {/* Spanish-speaking countries */}
      {americas.map(([id, c]) => (
        <g key={id} className="cmap-country" data-country={id} style={familyVars(id)} tabIndex={0} role="button" aria-label={byId.get(id)?.nameEs}>
          <path className="shape" d={c.d} stroke={INK} strokeWidth={1.5} strokeLinejoin="round" />
        </g>
      ))}

      {/* Illustrations (pointer-events off so taps reach the country below) */}
      <g pointerEvents="none">
        <Cactus x={d.cactus[0] + 4} y={d.cactus[1] - 6} />
        <Pyramid x={d.pyramid[0] + 24} y={d.pyramid[1] + 8} />
        <Palm x={d.palm[0] + 40} y={d.palm[1] + 10} />
        <CoffeeCup x={d.coffee[0] + 10} y={d.coffee[1] + 27} />
        <Sun x={d.sun[0]} y={d.sun[1]} />
        <Mountains x={d.andesNorth[0] - 22} y={d.andesNorth[1] - 4} />
        <Mountains x={d.andesSouth[0] + 6} y={d.andesSouth[1] - 30} />
        <Mountains x={d.andesPatagonia[0] + 6} y={d.andesPatagonia[1]} small />
      </g>

      {/* Flag pins on top */}
      {americas.map(([id, c]) => {
        const at = PIN[id] ?? c.c
        const far = Math.hypot(at[0] - c.c[0], at[1] - c.c[1]) > 20
        return <Pin key={id} id={id} at={at} anchor={far ? c.c : undefined} country={byId.get(id)!} />
      })}

      {byId.has("es") ? <Postcard id="es" country={byId.get("es")!} /> : null}
      {byId.has("gq") ? <Postcard id="gq" country={byId.get("gq")!} /> : null}
    </svg>
  )
}
