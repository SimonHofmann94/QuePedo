"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"
import { canOpenJourneyNode, journeyKey } from "@chingon/shared"
import { createClient } from "@/utils/supabase/server"
import { getJourneyState } from "@/lib/grammarJourney"

const attemptSchema = z.object({
  level: z.string().regex(/^(a1|a2|b1|b2|c1|c2)$/i),
  chapterId: z.number().int().min(0).max(99),
  step: z.union([z.number().int().min(0).max(99), z.literal("test")]),
  correct: z.number().int().min(0).max(64),
  total: z.number().int().min(1).max(64),
})

export type JourneyAttemptResult =
  | { ok: true; pct: number; passed: boolean }
  | { ok: false; pct: number; error: string }

/**
 * Record one finished step or chapter test. The lock is enforced here: a
 * learner can only score a node the map has already opened for them.
 * The DB function decides "passed" with its own thresholds.
 */
export async function recordJourneyAttempt(input: z.infer<typeof attemptSchema>): Promise<JourneyAttemptResult> {
  const parsed = attemptSchema.safeParse(input)
  if (!parsed.success || parsed.data.correct > parsed.data.total) {
    return { ok: false, pct: 0, error: "Datos inválidos" }
  }
  const { level, chapterId, step, correct, total } = parsed.data
  const pct = Math.round((correct / total) * 100)

  const state = await getJourneyState(level)
  if (!state) return { ok: false, pct, error: "Nivel sin ruta" }
  if (!canOpenJourneyNode(state.progress, journeyKey(chapterId, step), state.isAdmin)) {
    return { ok: false, pct, error: "Esta etapa sigue bloqueada" }
  }

  const supabase = await createClient()
  const { data, error } = await supabase.rpc("record_journey_attempt", {
    p_level: level.toLowerCase(),
    p_chapter_id: chapterId,
    p_step: String(step),
    p_pct: pct,
  })
  if (error) {
    console.error("[journey] attempt write failed:", error.message)
    return { ok: false, pct, error: "No se pudo guardar tu progreso" }
  }
  revalidatePath("/grammar")
  return { ok: true, pct, passed: data === true }
}
