// The grammar journey: the CEFR course as a trip through the Spanish-speaking
// world. Each level is a region, each chapter a stop at a real sight, and the
// chapter's sections are bundled into 1–5 "steps" (etapas) on the path to it.
// A chapter test at the end of the path unlocks the next stop.
//
// Pure data + pure functions, shared by web and (later) mobile. Progress rows
// live in user_grammar_journey (migration 030); the screens turn them into a
// Set of passed keys and call journeyProgress().
import type { GrammarQuestion } from './exerciseTypes'
import a1Steps from '../content/grammar-exercises/steps/a1.json'

/** Landscape drawn around a stop on the map. Reused across regions. */
export type JourneyBiome =
  | 'canyon' | 'colonial' | 'highland' | 'city' | 'canals'
  | 'valley' | 'cliffs' | 'jungle' | 'scrub' | 'beach'

export interface JourneyStop {
  chapterId: number
  /** Sight name exactly as in shared/content/culture/<country>.json. */
  sight: string
  /** File name (no extension) in web/public/journey/stickers/<country>/. */
  sticker: string
  biome: JourneyBiome
  /** Section indexes (into the chapter's `sections`) bundled per step. */
  steps: number[][]
}

export interface JourneyRegion {
  level: string
  country: string
  /** Shown on the map banner, e.g. "México". */
  name: string
  flag: string
  stops: JourneyStop[]
  /** The next region, teased (locked) at the end of the map. */
  next?: { level: string; name: string; flag: string; teaser: string }
}

/** Steps need this score to count as done; the chapter test needs more. */
export const STEP_PASS_PCT = 70
export const TEST_PASS_PCT = 80
export const TEST_QUESTIONS = 12

export const JOURNEY: Record<string, JourneyRegion> = {
  a1: {
    level: 'a1',
    country: 'mx',
    name: 'México',
    flag: '🇲🇽',
    // North to south: Sierra Tarahumara → Bajío → Valle de México → Oaxaca → Maya lands → Caribe.
    stops: [
      { chapterId: 0, sight: 'Barrancas del Cobre', sticker: 'barrancas-del-cobre', biome: 'canyon', steps: [[0], [1]] },
      { chapterId: 1, sight: 'Guanajuato', sticker: 'guanajuato', biome: 'colonial', steps: [[0], [1], [2, 3], [4]] },
      { chapterId: 2, sight: 'Teotihuacán', sticker: 'teotihuacan', biome: 'highland', steps: [[0], [1]] },
      { chapterId: 3, sight: 'Centro Histórico, CDMX', sticker: 'centro-historico-cdmx', biome: 'city', steps: [[0], [1], [2]] },
      { chapterId: 4, sight: 'Isla de las Muñecas', sticker: 'isla-de-las-munecas', biome: 'canals', steps: [[0, 1, 2], [3, 4], [5, 6], [7, 8, 9]] },
      { chapterId: 5, sight: 'Oaxaca de Juárez', sticker: 'oaxaca-de-juarez', biome: 'valley', steps: [[0]] },
      { chapterId: 6, sight: 'Hierve el Agua', sticker: 'hierve-el-agua', biome: 'cliffs', steps: [[0], [1, 2], [3, 4], [5]] },
      { chapterId: 7, sight: 'Palenque', sticker: 'palenque', biome: 'jungle', steps: [[0, 1], [2, 3], [4, 5]] },
      { chapterId: 8, sight: 'Chichén Itzá', sticker: 'chichen-itza', biome: 'scrub', steps: [[0], [1], [2]] },
      { chapterId: 9, sight: 'Tulum', sticker: 'tulum', biome: 'beach', steps: [[0, 1], [2, 3], [4], [5, 6, 7]] },
    ],
    next: { level: 'a2', name: 'Centroamérica y el Caribe', flag: '🇬🇹', teaser: 'Selva, volcanes y playas caribeñas' },
  },
}

export function getJourney(level: string): JourneyRegion | null {
  return JOURNEY[level.toLowerCase()] ?? null
}

export function getJourneyStop(level: string, chapterId: number): JourneyStop | null {
  return getJourney(level)?.stops.find((s) => s.chapterId === chapterId) ?? null
}

/** A step is a number (0-based) or the chapter test. */
export type JourneyStep = number | 'test'

/** Stable key for one node on the path: "3:1", "3:test". Matches the DB row (chapter_id, step). */
export const journeyKey = (chapterId: number, step: JourneyStep) => `${chapterId}:${step}`

/** "test" or a small non-negative integer, as it appears in a URL segment. */
export function parseJourneyStep(raw: string): JourneyStep | null {
  if (raw === 'test') return 'test'
  return /^\d{1,2}$/.test(raw) ? Number(raw) : null
}

export type JourneyNodeState = 'done' | 'current' | 'locked'

export interface JourneyNode {
  chapterId: number
  step: JourneyStep
  key: string
  state: JourneyNodeState
}

export interface JourneyProgress {
  /** Every node in path order: each stop's steps, then its test. */
  nodes: JourneyNode[]
  /** The first node not yet passed; null once the whole region is done. */
  current: JourneyNode | null
  /** Chapters whose test is passed. */
  stamps: number
  complete: boolean
}

/**
 * Turns the set of passed keys into states. Strictly linear: the first
 * unpassed node is "current", everything after it is locked — even nodes a
 * learner passed earlier as an admin, so the map never shows islands.
 */
export function journeyProgress(region: JourneyRegion, passed: ReadonlySet<string>): JourneyProgress {
  const nodes: JourneyNode[] = []
  let current: JourneyNode | null = null
  let stamps = 0
  for (const stop of region.stops) {
    const steps: JourneyStep[] = [...stop.steps.map((_, i) => i), 'test']
    for (const step of steps) {
      const key = journeyKey(stop.chapterId, step)
      let state: JourneyNodeState
      if (current) state = 'locked'
      else if (passed.has(key)) state = 'done'
      else state = 'current'
      const node = { chapterId: stop.chapterId, step, key, state }
      if (state === 'current') current = node
      if (state === 'done' && step === 'test') stamps++
      nodes.push(node)
    }
  }
  return { nodes, current, stamps, complete: current === null }
}

/** May this learner open the node? Admins may open everything. */
export function canOpenJourneyNode(progress: JourneyProgress, key: string, isAdmin: boolean): boolean {
  if (isAdmin) return true
  const node = progress.nodes.find((n) => n.key === key)
  return !!node && node.state !== 'locked'
}

/** The node after `key` in path order, or null at the end of the region. */
export function nextJourneyNode(progress: JourneyProgress, key: string): JourneyNode | null {
  const i = progress.nodes.findIndex((n) => n.key === key)
  return i >= 0 ? (progress.nodes[i + 1] ?? null) : null
}

// ---------------------------------------------------------------------------
// Step exercises (hand-written, one JSON per level, keyed "<chapterId>.<step>")

interface StepExerciseSet {
  level: string
  source: string
  steps: Record<string, GrammarQuestion[]>
}

const STEP_SETS: Record<string, StepExerciseSet> = {
  a1: a1Steps as StepExerciseSet,
}

export function getStepExercises(level: string, chapterId: number, step: number): GrammarQuestion[] {
  return STEP_SETS[level.toLowerCase()]?.steps[`${chapterId}.${step}`] ?? []
}

/** Every step exercise of one chapter, for mixing into the chapter test. */
export function getChapterStepExercises(level: string, chapterId: number): GrammarQuestion[] {
  const set = STEP_SETS[level.toLowerCase()]
  if (!set) return []
  return Object.entries(set.steps)
    .filter(([k]) => k.startsWith(`${chapterId}.`))
    .flatMap(([, list]) => list)
}

/** All step-exercise sets, for the integrity check. */
export const journeyStepExerciseSets = STEP_SETS
