'use server'

import { getLocale } from "next-intl/server"
import { z } from "zod"
import { generatedVocabularySchema, type GeneratedVocabularyWord } from "@/types/schemas"
import { createClient } from "@/utils/supabase/server"
import { ClaudeError, claudeJson } from "@chingon/shared/ai/claude"
import {
    MAX_COUNT,
    MAX_PROMPT_WORDS,
    RESPONSE_SCHEMA,
    buildPrompt,
} from "@/lib/vocabPrompt"

export async function generateVocabulary(userPrompt: string, count: number = 5): Promise<GeneratedVocabularyWord[]> {
    // This action spends money. Anonymous callers used to be able to drive the
    // AI bill straight from the landing page.
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error("Not authenticated")

    const trimmed = userPrompt.trim()
    if (!trimmed) throw new Error("Prompt is required")
    if (trimmed.split(/\s+/).length > MAX_PROMPT_WORDS) {
        throw new Error(`Prompt must be at most ${MAX_PROMPT_WORDS} words`)
    }
    const wordCount = Math.min(Math.max(Math.trunc(count) || 5, 1), MAX_COUNT)

    const locale = await getLocale()

    try {
        // Effort low: vocabulary lists don't need deep reasoning, and the user is
        // waiting on the dialog.
        const raw = await claudeJson({
            prompt: buildPrompt(trimmed, wordCount, locale),
            schema: RESPONSE_SCHEMA,
            effort: "low",
        })
        const parsed = z.object({ words: z.array(generatedVocabularySchema) }).safeParse(raw)

        if (!parsed.success) {
            console.error("Claude returned an unexpected shape:", parsed.error.issues)
            throw new Error("The model returned malformed vocabulary")
        }
        return parsed.data.words
    } catch (error) {
        console.error("Error generating vocabulary:", error)
        if (error instanceof ClaudeError && error.code === "KEY_MISSING") {
            throw new Error("API key not configured")
        }
        if (error instanceof Error) {
            throw new Error(`Failed to generate vocabulary: ${error.message}`)
        }
        throw new Error("Failed to generate vocabulary: Unknown error")
    }
}
