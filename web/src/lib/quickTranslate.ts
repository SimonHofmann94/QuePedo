// Quick translate: one word or short phrase in any of de/en/es → one
// vocabulary entry in the same shape as AI-generated vocabulary, so it can be
// saved as-is. Shared by the iPhone endpoint (app/api/quick) and the /quick page.
//
// Server-only (calls Claude). Not a "use server" file, so it can export the
// schema and plain helpers.
import { z } from "zod"
import { claudeJson } from "@chingon/shared/ai/claude"
import { generatedVocabularySchema } from "@/types/schemas"

export const QUICK_MAX_CHARS = 200

const meanings = { type: "array", items: { type: "string" } }

const QUICK_SCHEMA = {
    type: "object",
    properties: {
        source_language: { type: "string", enum: ["de", "en", "es"] },
        term: { type: "string" },
        translations: {
            type: "object",
            properties: { de: meanings, en: meanings, es: meanings },
            required: ["de", "en", "es"],
            additionalProperties: false,
        },
        context_sentence: { type: "string" },
        difficulty_rating: { type: "integer" },
        tags: { type: "array", items: { type: "string" } },
        synonyms: { type: "array", items: { type: "string" } },
        note: { type: "string" },
    },
    required: [
        "source_language", "term", "translations", "context_sentence",
        "difficulty_rating", "tags", "synonyms", "note",
    ],
    additionalProperties: false,
}

export const quickWordSchema = generatedVocabularySchema.extend({
    source_language: z.enum(["de", "en", "es"]),
    note: z.string().default(""),
})

export type QuickWord = z.infer<typeof quickWordSchema>

function buildQuickPrompt(input: string): string {
    return `You are the quick-translate feature of a Mexican-Spanish learning app.
The result is saved as ONE flashcard, so keep every field short and clean.

The learner typed: """${input}"""

It is a German, English or Spanish word or short phrase. Detect the language,
then return ONE vocabulary entry for the SPANISH side, in Mexican usage.

- source_language: "de", "en" or "es" (the language of the input).
- term: exactly ONE Spanish word or fixed expression, the one a Mexican would
  use (e.g. "el camión" for Bus, "la alberca" for Schwimmbad). Dictionary form;
  nouns carry their article. No alternatives, no slashes, no parentheses, no
  explanation. If the input is Spanish, use it (in dictionary form).
- translations.de / translations.en: the meaning in German / English as a list
  of 1 to 3 SHORT entries (1-4 words each), most common first. Usually ONE
  entry. Add a second or third only when the Spanish term has a genuinely
  different sense, never for near-synonyms. German nouns carry der/die/das.
  No explanations or examples inside the entries.
- translations.es: exactly ONE short Spanish definition (max. 8 words), not the
  term itself.
- context_sentence: one short, natural Mexican-Spanish sentence (max. 12 words).
- difficulty_rating: integer 1-5 (1 = A1, 5 = C1+).
- tags: 1-2 short English topic tags, lowercase.
- synonyms: 0-3 Spanish synonyms, empty list if none.
- note: at most one short German sentence on usage or a regional difference
  (e.g. "In Spanien sagt man eher el autobús."). Empty string if nothing useful.`
}

/** The model is told the limits; this enforces them so a card never overflows. */
function tidy(word: QuickWord): QuickWord {
    const clean = (xs: string[], max: number) =>
        [...new Set(xs.map((x) => x.trim()).filter(Boolean))].slice(0, max)
    return {
        ...word,
        term: word.term.trim(),
        translations: {
            de: clean(word.translations.de, 3),
            en: clean(word.translations.en, 3),
            es: clean(word.translations.es, 1),
        },
        tags: clean(word.tags, 2),
        synonyms: clean(word.synonyms, 3),
    }
}

/** Translate one input. Throws on AI or validation failure. */
export async function quickTranslate(input: string): Promise<QuickWord> {
    const raw = await claudeJson({
        prompt: buildQuickPrompt(input),
        schema: QUICK_SCHEMA,
        // A single word: speed matters more than deliberation.
        effort: "low",
        maxTokens: 4000,
    })
    return tidy(quickWordSchema.parse(raw))
}

/** Clean user input; null when empty or too long. */
export function normalizeQuickInput(text: unknown): string | null {
    if (typeof text !== "string") return null
    const trimmed = text.trim().replace(/\s+/g, " ")
    if (!trimmed || trimmed.length > QUICK_MAX_CHARS) return null
    return trimmed
}

/** Plain-text card for the iOS Shortcut's "Show Result" step. */
export function formatQuickDisplay(word: QuickWord, exists: boolean): string {
    const lines = [
        word.term,
        `🇩🇪 ${word.translations.de.join(" · ")}`,
        `🇬🇧 ${word.translations.en.join(" · ")}`,
    ]
    if (word.context_sentence) lines.push("", `„${word.context_sentence}“`)
    if (word.note) lines.push("", word.note)
    if (exists) lines.push("", "✓ Schon in deinen Vokabeln")
    return lines.join("\n")
}
