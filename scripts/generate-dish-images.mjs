#!/usr/bin/env node
// Generates the illustrated dishes for "A la mesa" with an image model.
//
// Images are generated once and committed; nothing runs in the app.
//
// Final set (Recraft, cut out, trimmed, WebP in web/public/culture/food/<cc>/):
//   RECRAFT_API_KEY=… node scripts/generate-dish-images.mjs --country all --final
// Existing images are kept unless --force; --dish "<name>" redoes one dish.
// Writes web/src/components/features/culture/mesa/dishes.generated.json, the
// list of dishes that have an illustration (the table falls back without one).
//
// Comparing models (raw images, no cut-out):
//   GEMINI_API_KEY=… RECRAFT_API_KEY=… node scripts/generate-dish-images.mjs --country mx --provider both --out /tmp/dishes
//
// Providers:
//   gemini  — Google "Nano Banana" image model. GEMINI_IMAGE_MODEL picks the
//             model id; without it the newest "*-image" model the key can see is used.
//   recraft — Recraft. RECRAFT_MODEL / RECRAFT_STYLE override the defaults.
//
// Every dish gets the same style prompt (top-down plate, flat illustration,
// app palette) so the whole table looks like one set. Pass --ref <png> to
// also show Nano Banana an approved image as a style reference.

import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs"
import { createRequire } from "node:module"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const here = dirname(fileURLToPath(import.meta.url))
const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, a, i, all) => (a.startsWith("--") ? [...acc, [a.slice(2), all[i + 1]]] : acc), []),
)
const country = args.country ?? "mx"
const final = "final" in args
const force = "force" in args
const provider = final ? "recraft" : (args.provider ?? "both")
const outDir = args.out ?? join(here, `../web/public/culture/food`)
const MANIFEST = join(here, "../web/src/components/features/culture/mesa/dishes.generated.json")
const only = args.dish // optional: one dish name

// What each dish should look like from above: short, visual, in English
// (image models follow English best). Keyed "<country>/<dish name>".
const LOOKS = JSON.parse(readFileSync(join(here, "dish-looks.json"), "utf8"))

// Kept under ~650 characters: Recraft cuts prompts at 1000, and the dish
// goes first so it is never the part that gets cut.
const STYLE = [
  "Top-down flat-lay illustration, seen exactly from above.",
  "On a round white Talavera ceramic plate with a cobalt-blue painted rim (or a clay bowl, cup, board or tray when the dish calls for it).",
  "Bold illustration for a playful app: simple shapes, dark ink outlines, bright Mexican mercado colours (chili orange, rosa pink, jade green, corn yellow, cobalt blue).",
  "Centered, filling 90% of a square frame, on a plain solid off-white background. No table, no tablecloth, no shadow.",
  "No text, no hands, no cutlery.",
].join(" ")

function promptFor(cc, food) {
  const look = LOOKS[`${cc}/${food.name}`] ?? (food.description?.en ?? "").slice(0, 300)
  return `${food.name}: ${look}. ${STYLE}`
}

export const slug = (s) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")

// --- Gemini / Nano Banana --------------------------------------------------

const GEMINI = "https://generativelanguage.googleapis.com/v1beta"

async function geminiModel(key) {
  if (process.env.GEMINI_IMAGE_MODEL) return process.env.GEMINI_IMAGE_MODEL
  const res = await fetch(`${GEMINI}/models?pageSize=200`, { headers: { "x-goog-api-key": key } })
  if (!res.ok) throw new Error(`Gemini models: ${res.status} ${await res.text()}`)
  const { models = [] } = await res.json()
  const ids = models
    .map((m) => m.name.replace(/^models\//, ""))
    .filter((id) => /image/.test(id) && !/imagen|preview-tts/.test(id))
    .sort()
  if (!ids.length) throw new Error("No Gemini image model visible to this key; set GEMINI_IMAGE_MODEL")
  console.log(`gemini image models: ${ids.join(", ")}`)
  // Prefer the full Flash image model ("Nano Banana") over lite/pro/preview variants.
  const flash = ids.filter((id) => /flash-image$/.test(id))
  return (flash.length ? flash : ids)[(flash.length ? flash : ids).length - 1]
}

async function gemini(prompt, ref) {
  const key = process.env.GEMINI_API_KEY
  if (!key) throw new Error("GEMINI_API_KEY is not set")
  const model = (gemini.model ??= await geminiModel(key))
  const parts = [{ text: prompt }]
  if (ref) parts.push({ text: "Match the illustration style of this reference image exactly:" }, { inline_data: { mime_type: "image/png", data: ref } })
  const res = await fetch(`${GEMINI}/models/${model}:generateContent`, {
    method: "POST",
    headers: { "x-goog-api-key": key, "content-type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts }],
      generationConfig: { responseModalities: ["IMAGE"], imageConfig: { aspectRatio: "1:1" } },
    }),
  })
  if (!res.ok) throw new Error(`Gemini ${model}: ${res.status} ${await res.text()}`)
  const json = await res.json()
  const img = json.candidates?.[0]?.content?.parts?.find((p) => p.inlineData || p.inline_data)
  const data = img?.inlineData ?? img?.inline_data
  if (!data) throw new Error(`Gemini returned no image: ${JSON.stringify(json).slice(0, 400)}`)
  return { bytes: Buffer.from(data.data, "base64"), ext: data.mimeType?.includes("jpeg") ? "jpg" : "png", model }
}

// --- Recraft ---------------------------------------------------------------

async function recraft(prompt) {
  const key = process.env.RECRAFT_API_KEY
  if (!key) throw new Error("RECRAFT_API_KEY is not set")
  const body = {
    prompt: prompt.slice(0, 1000), // Recraft caps prompt length
    style: process.env.RECRAFT_STYLE ?? "digital_illustration",
    size: "1024x1024",
    response_format: "b64_json",
    // Ask for a flat cream background so the plate can be cut out cleanly.
    controls: { background_color: { rgb: [252, 249, 243] } },
  }
  if (process.env.RECRAFT_MODEL) body.model = process.env.RECRAFT_MODEL
  const res = await fetch("https://external.api.recraft.ai/v1/images/generations", {
    method: "POST",
    headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
    body: JSON.stringify(body),
  })
  if (!res.ok) throw new Error(`Recraft: ${res.status} ${await res.text()}`)
  const json = await res.json()
  const item = json.data?.[0]
  if (item?.b64_json) return { bytes: Buffer.from(item.b64_json, "base64"), ext: "png", model: body.model ?? "recraft default" }
  if (item?.url) {
    const img = await fetch(item.url)
    const type = img.headers.get("content-type") ?? ""
    return { bytes: Buffer.from(await img.arrayBuffer()), ext: type.includes("svg") ? "svg" : type.includes("webp") ? "webp" : "png", model: body.model ?? "recraft default" }
  }
  throw new Error(`Recraft returned no image: ${JSON.stringify(json).slice(0, 400)}`)
}

// --- Cut-out ----------------------------------------------------------------

/** Recraft background removal, then trim to the dish and save a 512px WebP. */
async function cutOut(bytes, file) {
  const key = process.env.RECRAFT_API_KEY
  const form = new FormData()
  form.append("file", new Blob([bytes], { type: "image/webp" }), "dish.webp")
  form.append("response_format", "b64_json")
  const res = await fetch("https://external.api.recraft.ai/v1/images/removeBackground", {
    method: "POST",
    headers: { authorization: `Bearer ${key}` },
    body: form,
  })
  if (!res.ok) throw new Error(`Recraft removeBackground: ${res.status} ${await res.text()}`)
  const json = await res.json()
  const b64 = json.image?.b64_json ?? json.data?.[0]?.b64_json
  if (!b64) throw new Error(`removeBackground returned no image: ${JSON.stringify(json).slice(0, 300)}`)
  const sharp = createRequire(import.meta.url)("sharp")
  await sharp(Buffer.from(b64, "base64"))
    .trim({ threshold: 1 })
    .resize(512, 512, { fit: "inside" })
    .webp({ quality: 80, alphaQuality: 90 })
    .toFile(file)
}

// --- Run -------------------------------------------------------------------

const contentDir = join(here, "../shared/content/culture")
const countries =
  country === "all" ? readdirSync(contentDir).filter((f) => /^[a-z]{2}\.json$/.test(f)).map((f) => f.slice(0, 2)).sort() : [country]
const ref = args.ref ? readFileSync(args.ref).toString("base64") : undefined
const providers = provider === "both" ? ["gemini", "recraft"] : [provider]

let failed = 0
for (const cc of countries) {
  const content = JSON.parse(readFileSync(join(contentDir, `${cc}.json`), "utf8"))
  const foods = (content.food ?? []).filter((f) => !only || f.name === only)
  for (const p of providers) {
    const dir = final ? join(outDir, cc) : join(outDir, p)
    mkdirSync(dir, { recursive: true })
    for (const food of foods) {
      const name = final ? slug(food.name) : `${cc}-${slug(food.name)}`
      const finalFile = join(dir, `${name}.webp`)
      if (final && !force && !only && existsSync(finalFile)) continue
      try {
        const prompt = promptFor(cc, food)
        const out = p === "gemini" ? await gemini(prompt, ref) : await recraft(prompt)
        if (final) {
          await cutOut(out.bytes, finalFile)
          console.log(`✓ ${cc} ${food.name} → ${finalFile}`)
        } else {
          const file = join(dir, `${name}.${out.ext}`)
          writeFileSync(file, out.bytes)
          console.log(`✓ ${p} (${out.model}) ${food.name} → ${file}`)
        }
      } catch (err) {
        failed++
        console.error(`✗ ${cc} ${p} ${food.name}: ${err.message.slice(0, 300)}`)
      }
    }
  }
}

if (final) {
  // Manifest: every dish that has an illustration on disk, per country.
  const manifest = {}
  for (const cc of readdirSync(contentDir).filter((f) => /^[a-z]{2}\.json$/.test(f)).map((f) => f.slice(0, 2)).sort()) {
    const content = JSON.parse(readFileSync(join(contentDir, `${cc}.json`), "utf8"))
    const have = (content.food ?? []).map((f) => slug(f.name)).filter((s) => existsSync(join(outDir, cc, `${s}.webp`)))
    if (have.length) manifest[cc] = have
  }
  mkdirSync(dirname(MANIFEST), { recursive: true })
  writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2) + "\n")
  console.log(`manifest: ${Object.values(manifest).flat().length} dishes`)
}
process.exit(failed ? 1 : 0)
