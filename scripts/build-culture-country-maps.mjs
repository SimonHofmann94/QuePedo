#!/usr/bin/env node
// Builds the per-country geometry for the illustrated country maps
// ("Qué visitar" on /culture/[id]).
//
// For each country: Natural Earth 1:10m shapes (world-atlas), a Mercator
// projection fitted to the mainland, the country path, its neighbours as one
// inert path, and Spanish labels for the neighbours in frame. The projection
// parameters are saved too, so the server can place sight pins (which come
// from editable content) without any map library.
//
// Writes web/src/components/features/culture/map/countries/<id>.json
// Run: npm run build:culture-map

import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { createRequire } from "node:module"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { feature, merge } from "topojson-client"
import { presimplify, simplify } from "topojson-simplify"
import { geoContains, geoMercator, geoPath } from "d3-geo"

const require = createRequire(import.meta.url)
const here = dirname(fileURLToPath(import.meta.url))
const OUT_DIR = join(here, "../web/src/components/features/culture/map/countries")

const topo = JSON.parse(readFileSync(require.resolve("world-atlas/countries-10m.json"), "utf8"))
const pre = presimplify(topo)
const baseGeoms = pre.objects.countries.geometries

const COUNTRIES = {
  mx: "484", gt: "320", sv: "222", hn: "340", ni: "558", cr: "188", pa: "591",
  cu: "192", do: "214", pr: "630", co: "170", ve: "862", ec: "218", pe: "604",
  bo: "068", cl: "152", ar: "032", py: "600", uy: "858", es: "724", gq: "226",
}

// Spanish names for neighbours that show up in frame (by world-atlas name).
const ES_NAMES = {
  "United States of America": "EE. UU.", Mexico: "México", Guatemala: "Guatemala",
  Belize: "Belice", "El Salvador": "El Salvador", Honduras: "Honduras",
  Nicaragua: "Nicaragua", "Costa Rica": "Costa Rica", Panama: "Panamá",
  Colombia: "Colombia", Venezuela: "Venezuela", Ecuador: "Ecuador", Peru: "Perú",
  Bolivia: "Bolivia", Chile: "Chile", Argentina: "Argentina", Paraguay: "Paraguay",
  Uruguay: "Uruguay", Brazil: "Brasil", Guyana: "Guyana", Suriname: "Surinam",
  Haiti: "Haití", "Dominican Rep.": "Rep. Dominicana", Cuba: "Cuba",
  Jamaica: "Jamaica", Bahamas: "Bahamas", "Puerto Rico": "Puerto Rico",
  Portugal: "Portugal", France: "Francia", Morocco: "Marruecos", Algeria: "Argelia",
  Andorra: "Andorra", Cameroon: "Camerún", Gabon: "Gabón",
  "Trinidad and Tobago": "Trinidad y Tobago", "U.S. Virgin Is.": "Islas Vírgenes",
}

const W = 600
const PAD = 34

const round = (d) => d.replace(/-?\d+\.\d+/g, (n) => (Math.round(+n * 10) / 10).toString())
const polyFeature = (coords) => ({ type: "Feature", geometry: { type: "Polygon", coordinates: coords } })
const polygonsOf = (f) =>
  f.geometry.type === "MultiPolygon" ? f.geometry.coordinates : [f.geometry.coordinates]

/** Lon/lat bbox of the mainland: polygons at least 3% of the largest one (drops Galápagos, Rapa Nui, Canarias…). */
function mainlandBounds(f) {
  const unit = geoPath(geoMercator())
  const polys = polygonsOf(f)
  const areas = polys.map((p) => unit.area(polyFeature(p)))
  const max = Math.max(...areas)
  const keep = polys.filter((_, i) => areas[i] >= max * 0.03)
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity]
  for (const p of keep) for (const [x, y] of p[0]) {
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y)
  }
  return [[x0, y0], [x1, y1]]
}

mkdirSync(OUT_DIR, { recursive: true })
let total = 0

/** Removes islets and fjord fragments under minArea px² — dirt at phone size. */
function dropSpecks(path, f, minArea) {
  if (f.geometry.type !== "MultiPolygon") return f
  const keep = f.geometry.coordinates.filter((p) => path.area(polyFeature(p)) >= minArea)
  return keep.length ? { ...f, geometry: { ...f.geometry, coordinates: keep } } : f
}

for (const [id, iso] of Object.entries(COUNTRIES)) {
  let [[x0, y0], [x1, y1]] = mainlandBounds(feature(pre, baseGeoms.find((g) => g.id === iso)))
  // Stretch the frame to take in bundled sights that sit just off the
  // mainland (Vieques, Isla de la Juventud…) — but not far-flung ones like
  // Rapa Nui or Galápagos, which the map shows on a "lejos" card instead.
  const content = JSON.parse(readFileSync(join(here, `../shared/content/culture/${id}.json`), "utf8"))
  const dx = (x1 - x0) * 0.35
  const dy = (y1 - y0) * 0.35
  for (const s of content.sights ?? []) {
    if (s.lng < x0 - dx || s.lng > x1 + dx || s.lat < y0 - dy || s.lat > y1 + dy) continue
    x0 = Math.min(x0, s.lng - 0.05); x1 = Math.max(x1, s.lng + 0.05)
    y0 = Math.min(y0, s.lat - 0.05); y1 = Math.max(y1, s.lat + 0.05)
  }
  const box = { type: "MultiPoint", coordinates: [[x0, y0], [x1, y1]] }

  // Height follows the country's shape, clamped so Chile stays a tall card
  // and Cuba a wide one rather than a sliver.
  const unit = geoMercator()
  const [[ux0, uy0], [ux1, uy1]] = geoPath(unit).bounds(box)
  const aspect = (uy1 - uy0) / (ux1 - ux0 || 1)
  const H = Math.round(W * Math.min(1.5, Math.max(0.62, aspect)))

  const proj = geoMercator().fitExtent([[PAD, PAD + 14], [W - PAD, H - PAD]], box)
  proj.clipExtent([[0, 0], [W, H]])
  const path = geoPath(proj)

  // Simplify at this map's own scale: drop vertices whose Visvalingam
  // triangle is under ~1.2 px² once projected. Small countries keep their
  // detail, big ones (Chile's fjords) lose the noise.
  const pxPerDeg = proj.scale() * (Math.PI / 180)
  const simple = simplify(pre, 1.2 / (pxPerDeg * pxPerDeg))
  const geoms = simple.objects.countries.geometries
  const f = dropSpecks(path, feature(simple, geoms.find((g) => g.id === iso)), 3)

  // Neighbours: every other country with something inside the frame.
  const inFrame = geoms.filter((g) => {
    if (g.id === iso) return false
    const b = path.bounds(feature(simple, g))
    return Number.isFinite(b[0][0]) && b[1][0] - b[0][0] > 0.5 && b[1][1] - b[0][1] > 0.5
  })
  const neighbours = inFrame.length
    ? round(path(dropSpecks(path, { type: "Feature", geometry: merge(simple, inFrame) }, 3)))
    : ""

  // Label a neighbour only when a decent chunk of it is visible.
  const labels = []
  for (const g of inFrame) {
    const nf = feature(simple, g)
    const name = ES_NAMES[nf.properties.name]
    if (!name || path.area(nf) < 5000) continue
    // centroid of the part that's actually visible (the path is clipped to the frame)
    const [cx, cy] = path.centroid(nf)
    if (!Number.isFinite(cx)) continue
    labels.push({
      name,
      at: [Math.round(Math.min(W - 50, Math.max(50, cx))), Math.round(Math.min(H - 20, Math.max(30, cy)))],
    })
  }

  // Which corners are open sea, for the title card and compass to sit on.
  const land = [f, ...inFrame.map((g) => feature(simple, g))]
  const isSea = (x, y) => {
    const ll = proj.invert([x, y])
    return !land.some((g) => geoContains(g, ll))
  }
  const cornerFree = (cx, cy, bw, bh) => {
    for (let i = 0; i <= 6; i++) for (let j = 0; j <= 6; j++) {
      if (!isSea(cx + (bw * i) / 6, cy + (bh * j) / 6)) return false
    }
    return true
  }
  const free = {
    tl: cornerFree(0, 0, 230, 70),
    tr: cornerFree(W - 230, 0, 230, 70),
    bl: cornerFree(0, H - 90, 110, 90),
    br: cornerFree(W - 110, H - 90, 110, 90),
  }

  const k = proj.scale()
  const [tx, ty] = proj.translate()
  const out = {
    w: W,
    h: H,
    // Plain Mercator: x = tx + k·λ, y = ty − k·ln(tan(π/4 + φ/2)), λ/φ in radians.
    projection: { k: +k.toFixed(4), tx: +tx.toFixed(3), ty: +ty.toFixed(3) },
    d: round(path(f)),
    neighbours,
    labels,
    free,
  }

  // Sanity check: our formula must agree with d3's projection.
  const [px, py] = proj([x0, y0])
  const rad = Math.PI / 180
  const fx = tx + k * x0 * rad
  const fy = ty - k * Math.log(Math.tan(Math.PI / 4 + (y0 * rad) / 2))
  if (Math.abs(px - fx) > 0.01 || Math.abs(py - fy) > 0.01) throw new Error(`projection mismatch for ${id}`)

  const json = JSON.stringify(out)
  total += json.length
  writeFileSync(join(OUT_DIR, `${id}.json`), json)
  console.log(`${id}: ${W}×${H}, ${(json.length / 1024).toFixed(1)} KB, ${labels.length} labels`)
}
console.log(`total ${(total / 1024).toFixed(0)} KB`)
