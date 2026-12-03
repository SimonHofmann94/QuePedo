#!/usr/bin/env node
// Generates the sight stickers for the grammar journey map with Recraft.
//
// One sticker per sight: a small illustrated landmark, cut out, trimmed and
// saved as a 512px WebP in web/public/journey/stickers/<cc>/<slug>.webp.
// Images are generated once and committed; nothing runs in the app.
//
//   RECRAFT_API_KEY=… node scripts/generate-sight-stickers.mjs --country mx
//   … --sight "Tulum" --force      # redo one sticker
//   … --raw /tmp/stickers           # also keep the uncut originals

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { createRequire } from "node:module"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const here = dirname(fileURLToPath(import.meta.url))
const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, a, i, all) => (a.startsWith("--") ? [...acc, [a.slice(2), all[i + 1]]] : acc), []),
)
const country = args.country ?? "mx"
const force = "force" in args
const only = args.sight
const outDir = join(here, `../web/public/journey/stickers/${country}`)

// What each landmark should look like, in English (image models follow it best).
const LOOKS = {
  "mx/Teotihuacán": "the wide, flat-topped Pyramid of the Sun in Teotihuacán (no temple on top) with the long Avenue of the Dead and the smaller Pyramid of the Moon behind, dry grass, a nopal cactus",
  "mx/Centro Histórico, CDMX": "the Palacio de Bellas Artes with its orange domes and white marble facade, a Mexican flag",
  "mx/Chichén Itzá": "the stepped Maya pyramid El Castillo with four staircases and a temple on top, green jungle at its base",
  "mx/Tulum": "the small Maya temple El Castillo on a cliff above a turquoise Caribbean sea, palm trees and sand",
  "mx/Oaxaca de Juárez": "the ornate stone church of Santo Domingo with two bell towers, agave plants in front",
  "mx/Hierve el Agua": "a white petrified waterfall made of mineral rock hanging off a green mountain, with round turquoise pools on the cliff edge",
  "mx/Guanajuato": "a hillside of colourful houses in pink, yellow and blue with the domed basilica in the middle",
  "mx/Isla de las Muñecas": "a colourful trajinera boat on a green canal with a small wooden hut and a few old dolls hanging on a tree, slightly spooky but cute",
  "mx/Barrancas del Cobre": "deep layered copper canyon with red cliffs, pine trees and a small train on a bridge",
  "mx/Palenque": "the grey Maya Temple of the Inscriptions with a small temple house on top, stepped stone pyramid, surrounded by bright green jungle trees and a toucan",
}

// Same style for every sticker so the whole map reads as one set.
const STYLE = [
  "Die-cut sticker of a miniature landmark, slight three-quarter view, compact and iconic.",
  "Bold illustration for a playful app: simple shapes, dark ink outlines, bright Mexican mercado colours (chili orange, rosa pink, jade green, corn yellow, cobalt blue).",
  "Thick white sticker border around the whole shape. Centered, filling 85% of a square frame, plain solid off-white background.",
  "Absolutely no text, letters, signs or labels. No people. No shadow. Irregular sticker outline following the shape, not a square card.",
].join(" ")

export const slug = (s) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")

async function recraft(prompt) {
  const key = process.env.RECRAFT_API_KEY
  if (!key) throw new Error("RECRAFT_API_KEY is not set")
  const body = {
    prompt: prompt.slice(0, 1000),
    style: process.env.RECRAFT_STYLE ?? "digital_illustration",
    size: "1024x1024",
    response_format: "b64_json",
    controls: { background_color: { rgb: [252, 249, 243] } },
  }
  if (process.env.RECRAFT_MODEL) body.model = process.env.RECRAFT_MODEL
  const res = await fetch("https://external.api.recraft.ai/v1/images/generations", {
    method: "POST",
    headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
    body: JSON.stringify(body),
  })
  if (!res.ok) throw new Error(`Recraft: ${res.status} ${await res.text()}`)
  const item = (await res.json()).data?.[0]
  if (item?.b64_json) return Buffer.from(item.b64_json, "base64")
  if (item?.url) return Buffer.from(await (await fetch(item.url)).arrayBuffer())
  throw new Error("Recraft returned no image")
}

async function cutOut(bytes, file) {
  const form = new FormData()
  form.append("file", new Blob([bytes], { type: "image/png" }), "sticker.png")
  form.append("response_format", "b64_json")
  const res = await fetch("https://external.api.recraft.ai/v1/images/removeBackground", {
    method: "POST",
    headers: { authorization: `Bearer ${process.env.RECRAFT_API_KEY}` },
    body: form,
  })
  if (!res.ok) throw new Error(`Recraft removeBackground: ${res.status} ${await res.text()}`)
  const json = await res.json()
  const b64 = json.image?.b64_json ?? json.data?.[0]?.b64_json
  if (!b64) throw new Error("removeBackground returned no image")
  const sharp = createRequire(join(here, "../web/package.json"))("sharp")
  await sharp(Buffer.from(b64, "base64"))
    .trim({ threshold: 1 })
    .resize(512, 512, { fit: "inside" })
    .webp({ quality: 82, alphaQuality: 90 })
    .toFile(file)
}

const data = JSON.parse(readFileSync(join(here, `../shared/content/culture/${country}.json`), "utf8"))
mkdirSync(outDir, { recursive: true })
if (args.raw) mkdirSync(args.raw, { recursive: true })

const sights = data.sights.filter((s) => !only || s.name === only)
// One at a time: Recraft rate-limits parallel requests (429).
for (const s of sights) {
  await (async () => {
    const file = join(outDir, `${slug(s.name)}.webp`)
    if (existsSync(file) && !force) return console.log(`skip ${s.name}`)
    const look = LOOKS[`${country}/${s.name}`] ?? (s.description?.en ?? "").slice(0, 250)
    try {
      const raw = await recraft(`${s.name}: ${look}. ${STYLE}`)
      if (args.raw) writeFileSync(join(args.raw, `${slug(s.name)}.png`), raw)
      await cutOut(raw, file)
      console.log(`ok   ${s.name}`)
    } catch (e) {
      console.error(`FAIL ${s.name}: ${e.message}`)
    }
  })()
}
