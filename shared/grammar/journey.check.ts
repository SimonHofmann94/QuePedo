// Contract for the grammar journey config (shared/grammar/journey.ts).
// Run: npx tsx shared/grammar/journey.check.ts
//
// Catches the mistakes that only show up as a broken map: a section left out
// of every step, a step without exercises, a sticker or sight that does not
// exist, and lock logic that lets a learner skip ahead.
import assert from 'node:assert'
import { existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { grammarLevels } from './index'
import { getCultureCountry } from '../content/culture'
import {
  JOURNEY,
  canOpenJourneyNode,
  getStepExercises,
  journeyKey,
  journeyProgress,
  nextJourneyNode,
} from './journey'

const here = dirname(fileURLToPath(import.meta.url))

for (const region of Object.values(JOURNEY)) {
  const level = grammarLevels[region.level]
  assert.ok(level, `${region.level}: no grammar level`)
  assert.deepEqual(
    region.stops.map((s) => s.chapterId),
    level.chapters.map((c) => c.id),
    `${region.level}: stops must cover every chapter, in order`,
  )
  const country = getCultureCountry(region.country)
  assert.ok(country, `${region.level}: unknown culture country ${region.country}`)

  for (const stop of region.stops) {
    const at = `${region.level}/${stop.chapterId}`
    const chapter = level.chapters.find((c) => c.id === stop.chapterId)!
    const covered = stop.steps.flat().sort((a, b) => a - b)
    assert.deepEqual(
      covered, chapter.sections.map((_, i) => i),
      `${at}: steps must use every section exactly once`,
    )
    assert.ok(stop.steps.length >= 1 && stop.steps.length <= 5, `${at}: 1–5 steps`)
    stop.steps.forEach((_, i) =>
      assert.ok(getStepExercises(region.level, stop.chapterId, i).length >= 4, `${at} step ${i}: needs ≥4 exercises`),
    )
    assert.ok(country!.sights.some((s) => s.name === stop.sight), `${at}: sight «${stop.sight}» not in ${region.country}.json`)
    const sticker = join(here, `../../web/public/journey/stickers/${region.country}/${stop.sticker}.webp`)
    assert.ok(existsSync(sticker), `${at}: sticker missing — ${sticker}`)
  }

  // Lock logic: fresh learner sits on the very first step, nothing else open.
  const fresh = journeyProgress(region, new Set())
  assert.equal(fresh.current?.key, journeyKey(region.stops[0].chapterId, 0))
  assert.ok(!canOpenJourneyNode(fresh, journeyKey(region.stops[0].chapterId, 'test'), false))
  assert.ok(canOpenJourneyNode(fresh, journeyKey(region.stops[0].chapterId, 'test'), true), 'admins open everything')

  // Passing steps out of order must not open later nodes.
  const gap = journeyProgress(region, new Set([journeyKey(region.stops[0].chapterId, 1)]))
  assert.equal(gap.current?.key, journeyKey(region.stops[0].chapterId, 0))
  assert.equal(gap.nodes.filter((n) => n.state === 'done').length, 0)

  // Everything passed → complete, every chapter stamped.
  const all = journeyProgress(region, new Set(fresh.nodes.map((n) => n.key)))
  assert.ok(all.complete && all.current === null)
  assert.equal(all.stamps, region.stops.length)
  assert.equal(nextJourneyNode(all, fresh.nodes.at(-1)!.key), null)
}

console.log(`✓ journey.check.ts — ${Object.keys(JOURNEY).length} region(s)`)
