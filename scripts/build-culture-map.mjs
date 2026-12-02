#!/usr/bin/env node
// Builds the geometry for the illustrated culture map.
//
// Projects Natural Earth 1:50m country shapes (via the `world-atlas` package)
// once, at build time, into SVG path strings, and writes them to
// web/src/components/features/culture/map/geo.generated.ts. The map component
// then draws plain inline SVG: no map library, no tiles, no runtime projection.
//
// Run: npm run build:culture-map

import { readFileSync, writeFileSync } from "node:fs"
import { createRequire } from "node:module"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { feature, merge } from "topojson-client"
import { presimplify, simplify, quantile } from "topojson-simplify"
import { geoAzimuthalEqualArea, geoMercator, geoPath } from "d3-geo"

const require = createRequire(import.meta.url)
const here = dirname(fileURLToPath(import.meta.url))
const OUT = join(here, "../web/src/components/features/culture/map/geo.generated.ts")

const topo = JSON.parse(readFileSync(require.resolve("world-atlas/countries-50m.json"), "utf8"))
// Drop the smallest ~35% of vertex weights: smoother, hand-drawn-ish coasts
// and a much smaller file, without losing recognisable shapes.
const simple = simplify(presimplify(topo), quantile(presimplify(topo), 0.35))
const geoms = simple.objects.countries.geometries

// ISO numeric (world-atlas ids) → our lowercase ISO-2 country ids.
const AMERICAS = {
  "484": "mx", "320": "gt", "222": "sv", "340": "hn", "558": "ni", "188": "cr",
  "591": "pa", "192": "cu", "214": "do", "630": "pr", "170": "co", "862": "ve",
  "218": "ec", "604": "pe", "068": "bo", "152": "cl", "032": "ar", "600": "py",
  "858": "uy",
}

// Main frame: Latin America on a gently curved azimuthal projection, which
// reads like a globe seen from above rather than a stretched Mercator sheet.
export const W = 600
export const H = 700

const featureOf = (id) => feature(simple, geoms.find((g) => g.id === id))

const round = (d) => d.replace(/-?\d+\.\d+/g, (n) => (Math.round(+n * 10) / 10).toString())

/** Centroid of a feature's largest polygon, so Galápagos or Easter Island don't pull it out to sea. */
function mainCentroid(path, f) {
  const polys = f.geometry.type === "MultiPolygon" ? f.geometry.coordinates : [f.geometry.coordinates]
  let best = null
  let bestArea = -1
  for (const p of polys) {
    const g = { type: "Feature", geometry: { type: "Polygon", coordinates: p } }
    const a = path.area(g)
    if (a > bestArea) {
      bestArea = a
      best = g
    }
  }
  return path.centroid(best).map((n) => Math.round(n * 10) / 10)
}

/** Drops specks (tiny islets, fjord fragments) smaller than minArea px² — they read as dirt at phone size. */
function dropSpecks(path, f, minArea) {
  if (f.geometry.type !== "MultiPolygon") return f
  const keep = f.geometry.coordinates.filter(
    (p) => path.area({ type: "Feature", geometry: { type: "Polygon", coordinates: p } }) >= minArea,
  )
  return keep.length ? { ...f, geometry: { ...f.geometry, coordinates: keep } } : f
}

// --- Main map --------------------------------------------------------------

const main = geoAzimuthalEqualArea()
  .rotate([76, 10])
  .clipExtent([[0, 0], [W, H]])
// Fit to the Mexico-to-Tierra-del-Fuego box, leaving the right edge for the
// Spain / Guinea Ecuatorial postcards and room around the edges for decor.
main.fitExtent(
  [[18, 26], [W - 66, H - 16]],
  {
    type: "MultiPoint",
    coordinates: [[-117.5, 32.7], [-86.7, 21.5], [-34.8, -7.2], [-65, -55.5], [-81.3, -4.7], [-106, 23]],
  },
)
const mainPath = geoPath(main)

const countries = {}
for (const [iso, id] of Object.entries(AMERICAS)) {
  const f = dropSpecks(mainPath, featureOf(iso), 2)
  countries[id] = { d: round(mainPath(f)), c: mainCentroid(mainPath, f) }
}

// Everything else in frame (Brazil, the Guianas, Belize, Haiti, the US…),
// merged into one inert backdrop path.
const otherAmericas = geoms.filter((g) => {
  if (AMERICAS[g.id]) return false
  const b = mainPath.bounds(feature(simple, g))
  return Number.isFinite(b[0][0]) && b[1][0] > 0 && b[0][0] < W && b[1][1] > 0 && b[0][1] < H
})
const backdrop = round(mainPath(dropSpecks(mainPath, { type: "Feature", geometry: merge(simple, otherAmericas) }, 3)))

// A few non-hispanic neighbours get a faint label so the map is readable.
const neighbourLabels = [
  { name: "Brasil", at: main([-52, -11]) },
  { name: "EE. UU.", at: main([-101, 34.5]) },
].map((l) => ({ name: l.name, at: l.at.map((n) => Math.round(n)) }))

// Spots for the illustrations, as [lng, lat] → projected [x, y].
const decorAt = {
  cactus: [-109.5, 29.2],     // Sonora desert
  pyramid: [-98.8, 19.7],     // Teotihuacán
  palm: [-79.5, 22.2],        // Cuba
  coffee: [-72.2, 2.2],       // Colombia (Eje Cafetero sits under the pins)
  sun: [-79.5, -13],          // Inti, off the Peruvian coast
  andesNorth: [-68.4, -21],   // Altiplano
  andesSouth: [-69.9, -32.6], // Aconcagua
  andesPatagonia: [-72.5, -48.5],
  pacific: [-98, -18],
  caribbean: [-72, 14.6],
  atlantic: [-30, -38],
}
const decor = Object.fromEntries(
  Object.entries(decorAt).map(([k, ll]) => [k, main(ll).map((n) => Math.round(n))]),
)

// --- Postcard insets -------------------------------------------------------

function inset(isoMain, extent, box, neighbours) {
  const proj = geoMercator().fitExtent(
    [[0, 0], box],
    { type: "MultiPoint", coordinates: extent },
  )
  proj.clipExtent([[0, 0], box])
  const p = geoPath(proj)
  const f = featureOf(isoMain)
  const around = geoms.filter((g) => neighbours.includes(g.id))
  return {
    d: round(p(f)),
    c: mainCentroid(p, f),
    backdrop: round(p(merge(simple, around))),
  }
}

// Iberia + Baleares (the Canaries would turn the postcard into mostly ocean).
const spain = inset("724", [[-9.6, 44], [4.6, 35.8]], [150, 120], ["620", "250", "504", "012", "020"])
const guinea = inset("226", [[8.3, 3.9], [11.5, 0.8]], [110, 100], ["120", "266"])

// --- Write -----------------------------------------------------------------

const header = `// GENERATED by scripts/build-culture-map.mjs — do not edit by hand.
// Natural Earth 1:50m via world-atlas (public domain).
`
const body = `
export const MAP_W = ${W}
export const MAP_H = ${H}

/** Main-frame shapes for the Spanish-speaking countries of the Americas. c = label anchor. */
export const AMERICAS: Record<string, { d: string; c: [number, number] }> = ${JSON.stringify(countries)}

/** Every other country in frame, merged into one inert shape. */
export const BACKDROP = ${JSON.stringify(backdrop)}

export const NEIGHBOUR_LABELS: { name: string; at: [number, number] }[] = ${JSON.stringify(neighbourLabels)}

/** Postcard insets, each in its own local coordinate box. */
export const SPAIN = { w: 150, h: 120, ...${JSON.stringify(spain)} } as const
export const GUINEA = { w: 110, h: 100, ...${JSON.stringify(guinea)} } as const

/** Projected anchor points for the illustrations and sea labels. */
export const DECOR: Record<string, [number, number]> = ${JSON.stringify(decor)}
`
writeFileSync(OUT, header + body)
console.log(`wrote ${OUT} (${(Buffer.byteLength(header + body) / 1024).toFixed(1)} KB)`)
