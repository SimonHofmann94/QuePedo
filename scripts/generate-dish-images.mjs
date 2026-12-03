#!/usr/bin/env node
// Generates the illustrated dishes for "A la mesa" with an image model.
//
// Run once per country (images are stored, nothing runs in the app):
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

import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const here = dirname(fileURLToPath(import.meta.url))
const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, a, i, all) => (a.startsWith("--") ? [...acc, [a.slice(2), all[i + 1]]] : acc), []),
)
const country = args.country ?? "mx"
const provider = args.provider ?? "both"
const outDir = args.out ?? join(here, `../web/public/culture/food`)
const only = args.dish // optional: one dish name

// What each dish should look like from above. Short, visual, in English
// (image models follow English best). Dishes without an entry fall back to
// their name + the German description.
const LOOKS = {
  "el mole negro":
    "a piece of turkey covered in glossy almost-black mole negro sauce, sprinkled with toasted sesame seeds, a scoop of white rice with peas and carrot on the side",
  "los tacos al pastor":
    "three small open corn tortilla tacos in a row, filled with red-orange marinated pork al pastor, small pineapple chunks, chopped white onion and cilantro, two lime wedges on the plate",
  "el elote / los esquites":
    "a grilled corn cob on a wooden stick lying diagonally, slathered with mayonnaise, crumbled white cotija cheese and red chili powder, a lime half beside it",
  "el pozole":
    "a deep terracotta clay bowl of red pozole broth with big white hominy kernels and pork, topped with shredded green lettuce, thin radish slices and dried oregano, lime wedge on the rim",
  "el mezcal":
    "a small clay copita cup of clear mezcal on a little clay tray, with two orange slices and a tiny dish of orange-red sal de gusano salt",
}

const STYLE = [
  "Top-down flat-lay illustration, seen exactly from above (90° overhead).",
  "Served on a round white Talavera ceramic plate with a cobalt-blue painted rim pattern (use a clay bowl, cup or tray instead when the dish calls for it).",
  "Style: bold flat vector illustration for a playful language-learning app — chunky simple shapes, confident dark ink outlines (#1a1915), no gradients except soft flat shading,",
  "bright Mexican mercado palette: chili orange #ef5a1c, rosa #e91e7a, jade green #089a4f, maíz yellow #f5b81f, cielo blue #2563eb, warm cream #fcf9f3.",
  "The plate is centered and fills about 90% of a square frame. Plain solid warm off-white background #fcf9f3, no table, no shadow on the background.",
  "No text, no letters, no hands, no cutlery, no garnish outside the plate.",
].join(" ")

function promptFor(food) {
  const look = LOOKS[food.name] ?? `${food.name}: ${food.description?.de ?? food.description?.en ?? ""}`
  return `${STYLE}\n\nThe dish: ${food.name} — ${look}.`
}

const slug = (s) =>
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

// --- Run -------------------------------------------------------------------

const content = JSON.parse(readFileSync(join(here, `../shared/content/culture/${country}.json`), "utf8"))
const foods = (content.food ?? []).filter((f) => !only || f.name === only)
const ref = args.ref ? readFileSync(args.ref).toString("base64") : undefined
const providers = provider === "both" ? ["gemini", "recraft"] : [provider]

let failed = 0
for (const p of providers) {
  const dir = join(outDir, p)
  mkdirSync(dir, { recursive: true })
  for (const food of foods) {
    const name = `${country}-${slug(food.name)}`
    try {
      const out = p === "gemini" ? await gemini(promptFor(food), ref) : await recraft(promptFor(food))
      const file = join(dir, `${name}.${out.ext}`)
      writeFileSync(file, out.bytes)
      console.log(`✓ ${p} (${out.model}) ${food.name} → ${file}`)
    } catch (err) {
      failed++
      console.error(`✗ ${p} ${food.name}: ${err.message}`)
    }
  }
}
process.exit(failed ? 1 : 0)
