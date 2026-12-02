// Prompt + response schema for AI vocabulary generation (Claude structured outputs).
// Kept out of the "use server" action so it can be imported by a check script:
// a server action file can only export async functions, and pulling in
// utils/supabase/server drags in next/headers. See vocabPrompt.check.ts.
export const MAX_COUNT = 20
export const MAX_PROMPT_WORDS = 50

const meanings = { type: "array", items: { type: "string" } }

// Structured outputs need an object at the root, so the word list sits under
// `words`. Spanish words routinely carry several unrelated senses, so every
// language gets a LIST of meanings. `de`/`en` are always present so the UI can
// follow the app locale no matter which language the user typed their request
// in; `es` holds a short Spanish definition, which is what a Spanish-locale
// learner wants to read.
export const RESPONSE_SCHEMA = {
    type: "object",
    properties: {
        words: {
            type: "array",
            items: {
                type: "object",
                properties: {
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
                },
                required: ["term", "translations", "context_sentence", "difficulty_rating", "tags", "synonyms"],
                additionalProperties: false,
            },
        },
    },
    required: ["words"],
    additionalProperties: false,
}

export function buildPrompt(userPrompt: string, count: number, locale: string) {
    return `You are a Spanish vocabulary tutor. The learner's app language is "${locale}".

Generate ${count} Spanish vocabulary words for this request: "${userPrompt}"

For every word return translations in ALL THREE languages:
- "de": German translation(s)
- "en": English translation(s)
- "es": a short Spanish definition or close synonym (NOT the word itself)

Each is a LIST of meanings, ordered most-common first:
- Give SEVERAL meanings when the Spanish word genuinely has distinct senses.
  "el banco" -> de: ["die Bank (Geldinstitut)", "die Sitzbank"], en: ["bank", "bench"]
  "tiempo"   -> de: ["die Zeit", "das Wetter"],                  en: ["time", "weather"]
- Give exactly ONE meaning when the word has only one sense. Do NOT pad the list
  with near-synonyms: "la casa" is ["das Haus"], not ["das Haus", "das Heim", "die Wohnung"].
- German nouns include their article (der/die/das). Disambiguate with a short
  parenthetical when two senses would otherwise read identically.

Also return:
- term: the Spanish word or phrase, with its article for nouns ("el gato")
- context_sentence: one simple Spanish sentence using the word in its primary sense
- difficulty_rating: integer 1-5
- tags: English topic tags
- synonyms: Spanish synonyms, empty list if none`
}
