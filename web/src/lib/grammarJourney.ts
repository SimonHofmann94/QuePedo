// Server-side reads for the grammar journey map (030 user_grammar_journey).
//
// A missing table or a signed-out visitor degrades to "nothing passed yet":
// the map still renders, starting at the first step.
import { cache } from "react"
import { createClient, getAuthUser } from "@/utils/supabase/server"
import { getUserAccess } from "@/lib/premium"
import {
  getChapterExercises,
  getChapterStepExercises,
  getJourney,
  journeyKey,
  journeyProgress,
  mergePool,
  selectSession,
  TEST_QUESTIONS,
  type GrammarQuestion,
  type JourneyProgress,
  type JourneyRegion,
} from "@chingon/shared"

export interface JourneyState {
  region: JourneyRegion
  progress: JourneyProgress
  /** Best score per node key, for the "100 %" labels. */
  best: Record<string, number>
  isAdmin: boolean
}

/** Passed node keys + best scores for one level. Cached per request. */
const fetchJourneyRows = cache(async (level: string) => {
  const passed = new Set<string>()
  const best: Record<string, number> = {}
  try {
    const { data: { user } } = await getAuthUser()
    if (!user) return { passed, best }
    const supabase = await createClient()
    const { data, error } = await supabase
      .from("user_grammar_journey")
      .select("chapter_id, step, best_pct, passed")
      .eq("level", level)
    if (error) {
      console.error("[journey] progress read failed:", error.message)
      return { passed, best }
    }
    for (const row of data ?? []) {
      const step = row.step === "test" ? "test" : Number(row.step)
      const key = journeyKey(row.chapter_id as number, step)
      best[key] = row.best_pct as number
      if (row.passed) passed.add(key)
    }
  } catch (err) {
    console.error("[journey] progress read failed:", err)
  }
  return { passed, best }
})

export async function getJourneyState(level: string): Promise<JourneyState | null> {
  const region = getJourney(level)
  if (!region) return null
  const [{ passed, best }, { isAdmin }] = await Promise.all([
    fetchJourneyRows(region.level),
    getUserAccess(),
  ])
  return { region, progress: journeyProgress(region, passed), best, isAdmin }
}

/** Is a level open to this learner? Journey levels are; later ones wait for A1. */
export async function isGrammarLevelOpen(level: string): Promise<boolean> {
  const key = level.toLowerCase()
  if (key === "a1") return true
  const { isAdmin } = await getUserAccess()
  if (isAdmin) return true
  const a1 = await getJourneyState("a1")
  return !!a1?.progress.complete
}

/**
 * The chapter test: the chapter's 12-item bake plus every step exercise of
 * the chapter, 12 drawn with the usual type balance.
 */
export function getChapterTestQuestions(level: string, chapterId: number): GrammarQuestion[] {
  const pool = mergePool(getChapterExercises(level, chapterId) ?? [], getChapterStepExercises(level, chapterId))
  return selectSession(pool, TEST_QUESTIONS)
}

/**
 * Chapter ids the learner may read in the "Capítulos" view: on a journey
 * level, every chapter whose first step is open on the map; elsewhere, all
 * of them (the level itself is gated by isGrammarLevelOpen). Admins: all.
 */
export async function getReachedChapters(level: string, chapterIds: number[]): Promise<Set<number>> {
  const state = await getJourneyState(level)
  if (!state || state.isAdmin) return new Set(chapterIds)
  return new Set(
    chapterIds.filter((id) => state.progress.nodes.some((n) => n.chapterId === id && n.state !== "locked")),
  )
}

/** Chapter ids whose test is passed (✓ in the chapter list). */
export async function getStampedChapters(level: string): Promise<Set<number>> {
  const state = await getJourneyState(level)
  if (!state) return new Set()
  return new Set(state.progress.nodes.filter((n) => n.step === "test" && n.state === "done").map((n) => n.chapterId))
}
