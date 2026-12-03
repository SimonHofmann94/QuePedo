import generated from "./dishes.generated.json"

const manifest: Record<string, string[]> = generated

/** Same slug as scripts/generate-dish-images.mjs: "el elote / los esquites" → "el-elote-los-esquites". */
export function dishSlug(name: string) {
  return name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
}

/** Public path of a dish's illustration, if one was generated. */
export function dishIllustration(countryId: string, name: string): string | undefined {
  const slug = dishSlug(name)
  return manifest[countryId]?.includes(slug) ? `/culture/food/${countryId}/${slug}.webp` : undefined
}
