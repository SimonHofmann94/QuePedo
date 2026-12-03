import Link from "next/link"
import { notFound, redirect } from "next/navigation"
import { ArrowLeft } from "lucide-react"
import { getLocale } from "next-intl/server"
import {
  STEP_PASS_PCT,
  TEST_PASS_PCT,
  TEST_QUESTIONS,
  canOpenJourneyNode,
  getChapter,
  getCultureCountry,
  getJourneyStop,
  getStepExercises,
  journeyKey,
  nextJourneyNode,
  parseJourneyStep,
  selectSession,
} from "@chingon/shared"
import { Badge } from "@/components/ui/badge"
import { GrammarBlock } from "@/components/features/grammar/GrammarBlocks"
import type { JourneyFinish } from "@/components/features/grammar/journey/JourneyResult"
import { getChapterTestQuestions, getJourneyState } from "@/lib/grammarJourney"
import { ChapterExercises } from "../ChapterExercises"

/** First sentence or two of a sight's description, for the arrival card. */
function shortFact(text: string | undefined): string | undefined {
  if (!text) return undefined
  const sentences = text.match(/[^.!?]+[.!?]+/g) ?? [text]
  let out = ""
  for (const s of sentences) {
    if (out && (out + s).length > 200) break
    out += s
  }
  return out.trim()
}

export default async function JourneyStepPage({
  params,
}: {
  params: Promise<{ level: string; chapter: string; step: string }>
}) {
  const { level: rawLevel, chapter, step: rawStep } = await params
  const level = rawLevel.toLowerCase()
  const chapterId = Number(chapter)
  const step = parseJourneyStep(rawStep)
  const stop = Number.isInteger(chapterId) ? getJourneyStop(level, chapterId) : null
  if (step === null || !stop) notFound()
  if (step !== "test" && !stop.steps[step]) notFound()

  const state = (await getJourneyState(level))!
  const key = journeyKey(chapterId, step)
  if (!canOpenJourneyNode(state.progress, key, state.isAdmin)) redirect("/grammar")

  const locale = await getLocale()
  const data = getChapter(level, chapterId, locale)
  if (!data) notFound()

  const { region } = state
  const isTest = step === "test"
  const sections = isTest ? [] : stop.steps[step].map((i) => data.sections[i])
  const questions = isTest
    ? getChapterTestQuestions(level, chapterId)
    : (() => {
        const list = getStepExercises(level, chapterId, step)
        return selectSession(list, list.length)
      })()

  // Where "Ándale" goes once this node is passed.
  const next = nextJourneyNode(state.progress, key)
  const nextStop = next ? region.stops.find((s) => s.chapterId === next.chapterId)! : null
  const nextChapter = next ? getChapter(level, next.chapterId, locale) : null
  let nextLabel = "Al mapa"
  if (next && nextStop) {
    if (next.step === "test") nextLabel = "Examen"
    else if (next.chapterId === chapterId) nextLabel = `Etapa ${next.step + 1}`
    else nextLabel = nextStop.sight.split(",")[0]
  }
  const sightName = stop.sight.split(",")[0]
  const sight = getCultureCountry(region.country)?.sights.find((s) => s.name === stop.sight)
  const factLocale = locale === "de" ? "de" : "en"

  const journey: JourneyFinish = {
    level,
    chapterId,
    step,
    passPct: isTest ? TEST_PASS_PCT : STEP_PASS_PCT,
    mapHref: "/grammar",
    nextHref: next ? `/grammar/${level}/${next.chapterId}/${next.step}` : "/grammar",
    nextLabel,
    arrival: isTest
      ? {
          sight: sightName,
          stickerUrl: `/journey/stickers/${region.country}/${stop.sticker}.webp`,
          fact: shortFact(sight?.description?.[factLocale]),
          unlocked: nextChapter && next?.chapterId !== chapterId ? `Cap. ${next!.chapterId + 1} · ${nextChapter.title}` : undefined,
        }
      : undefined,
  }

  return (
    <div className="p-4 md:p-10">
      <div className="mx-auto max-w-3xl">
        <Link
          href="/grammar"
          className="mb-5 inline-flex items-center gap-2 text-ink-500 transition-colors hover:text-ink-800"
        >
          <ArrowLeft className="h-5 w-5" />
          <span className="font-mono text-xs uppercase tracking-wider">Volver al mapa</span>
        </Link>

        <div className="mb-3 flex flex-wrap items-center gap-2">
          <Badge color="chili" variant="soft" size="md">
            {level.toUpperCase()} · Cap. {chapterId + 1}
          </Badge>
          <Badge color={isTest ? "maiz" : "jade"} variant="solid" size="md">
            {isTest ? "🏁 Examen" : `Etapa ${step + 1} de ${stop.steps.length}`}
          </Badge>
        </div>
        <h1 className="font-display text-3xl font-extrabold leading-tight tracking-tight text-ink-800 md:text-4xl">
          {isTest ? `Rumbo a ${sightName}` : sections.map((s) => s.title).join(" · ")}
        </h1>
        <div className="mt-1 text-sm text-ink-500">{data.title}</div>

        {isTest ? (
          <div className="mt-6 flex items-center gap-4 rounded-[20px] border border-ink-100 bg-white p-5 shadow-sm">
            {/* eslint-disable-next-line @next/next/no-img-element -- static sticker, already sized */}
            <img
              src={journey.arrival!.stickerUrl}
              alt={sightName}
              width={96}
              height={96}
              className="h-24 w-24 flex-none object-contain grayscale"
            />
            <p className="text-[15px] leading-relaxed text-ink-700">
              {TEST_QUESTIONS} preguntas de todo el capítulo. Con {TEST_PASS_PCT} % o más llegas a{" "}
              <b>{sightName}</b>, ganas su sello y se abre el siguiente capítulo.
            </p>
          </div>
        ) : (
          <div className="mt-8 space-y-8">
            {sections.map((section) => (
              <section key={section.id}>
                {sections.length > 1 && (
                  <h2 className="font-display text-xl font-bold tracking-tight text-ink-800">{section.title}</h2>
                )}
                <div className="mt-4 space-y-4">
                  {section.blocks.map((block, i) => (
                    <GrammarBlock key={i} block={block} />
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}

        <div id="practica" className="mt-10 rounded-[24px] border border-ink-100 bg-white p-5 shadow-sm md:p-8">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="font-display text-2xl font-extrabold tracking-tight text-ink-800">
              {isTest ? "¡A la prueba!" : "¡Practica!"}
            </h2>
            <Badge color="maiz" variant="solid" size="sm">
              {questions.length} ejercicios · {journey.passPct} %
            </Badge>
          </div>
          <ChapterExercises exercises={questions} level={level} chapterId={chapterId} journey={journey} />
        </div>
      </div>
    </div>
  )
}
