"use server"

import { CLAUDE_MODEL, ClaudeError, claudeJson } from "@chingon/shared/ai/claude"
import {
  EXERCISES_PER_GENERATION,
  buildGrammarPrompt,
  getChapter,
  grammarQuestionsArraySchema,
  serializeChapterContent,
  toPoolItems,
  type GrammarQuestion,
} from "@chingon/shared"
import { createClient } from "@/utils/supabase/server"
import { getUserAccess } from "@/lib/premium"
import { recordActivity } from "@/actions/activity"

// Grammar pool writes. Reads live in web/src/lib/grammarPool.ts.
//
// Both actions are thin: the DB is the authorization boundary (027 gates
// add_grammar_exercises on premium-or-admin and record_grammar_progress on
// RLS), so these wrappers only shape data and translate errors.

export type GrammarProgressResult = { content_key: string; correct: boolean }

/**
 * Mark a finished session's items as seen. Fire-and-forget from the client:
 * a failure costs variety on the next visit, never the score the user just
 * earned, so it never surfaces as an error.
 */
export async function recordGrammarProgress(
  level: string,
  chapterId: number,
  results: GrammarProgressResult[],
): Promise<{ recorded: number }> {
  if (!results.length) return { recorded: 0 }
  await recordActivity()

  const supabase = await createClient()
  const { data, error } = await supabase.rpc("record_grammar_progress", {
    p_level: level.toLowerCase(),
    p_chapter_id: chapterId,
    p_results: results.slice(0, 64),
  })
  if (error) {
    console.error("[grammar] progress write failed:", error.message)
    return { recorded: 0 }
  }
  return { recorded: (data as number) ?? 0 }
}

/**
 * Generate a fresh batch for one chapter and add it to the shared pool.
 * Admin-only here (it spends money); premium users feed the same pool from
 * mobile through their existing 3-per-day quota.
 */
export async function adminGenerateGrammarExercises(
  level: string,
  chapterId: number,
  count: number = EXERCISES_PER_GENERATION,
): Promise<{ generated: number; inserted: number; model?: string; error?: string }> {
  const { isAdmin } = await getUserAccess()
  if (!isAdmin) return { generated: 0, inserted: 0, error: "Solo admins" }

  const chapter = getChapter(level, chapterId)
  if (!chapter) return { generated: 0, inserted: 0, error: "Capítulo no encontrado" }

  const wanted = Math.min(Math.max(Math.trunc(count) || EXERCISES_PER_GENERATION, 4), 16)
  const prompt = buildGrammarPrompt(level, chapter.title, serializeChapterContent(chapter), wanted)

  let exercises: GrammarQuestion[] | null = null
  const usedModel = CLAUDE_MODEL
  let lastError = "El modelo no devolvió ejercicios válidos"

  // No JSON schema here: the four exercise shapes (and the 4-tuple options)
  // go beyond what structured outputs express well, so the prompt asks for a
  // bare JSON array and Zod is the gate. Medium effort: the exercises have to
  // be grammatically right, which is worth a little thinking.
  try {
    const raw = await claudeJson({ prompt, effort: "medium" })
    const parsed = grammarQuestionsArraySchema.safeParse(raw)
    if (parsed.success) {
      exercises = parsed.data as GrammarQuestion[]
    } else {
      lastError = `Respuesta inválida de ${usedModel}`
    }
  } catch (err) {
    if (err instanceof ClaudeError && err.code === "KEY_MISSING") {
      console.error("[grammar] ANTHROPIC_API_KEY is not set")
      return { generated: 0, inserted: 0, error: "API key no configurada" }
    }
    lastError = err instanceof Error ? err.message : String(err)
    console.error(`[grammar] ${usedModel} failed:`, lastError)
  }

  if (!exercises?.length) return { generated: 0, inserted: 0, error: lastError }

  const supabase = await createClient()
  const { data, error } = await supabase.rpc("add_grammar_exercises", {
    p_level: level.toLowerCase(),
    p_chapter_id: chapterId,
    p_items: toPoolItems(exercises).slice(0, 16),
    p_source: "admin",
    p_model: usedModel,
  })
  if (error) {
    console.error("[grammar] pool insert failed:", error.message)
    return { generated: exercises.length, inserted: 0, error: "No se pudo guardar en el pool" }
  }

  // inserted < generated means the model repeated itself — expected, and the
  // unique index on content_key is what makes re-running safe.
  return { generated: exercises.length, inserted: (data as number) ?? 0, model: usedModel }
}
