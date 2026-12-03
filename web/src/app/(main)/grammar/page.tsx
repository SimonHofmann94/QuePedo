import Link from "next/link"
import { getLocale } from "next-intl/server"
import { getGrammarLevel, getStepExercises, TEST_QUESTIONS } from "@chingon/shared"
import { Badge } from "@/components/ui/badge"
import { JourneyMap } from "@/components/features/grammar/journey/JourneyMap"
import { ScrollToCurrent } from "@/components/features/grammar/journey/ScrollToCurrent"
import { getJourneyState } from "@/lib/grammarJourney"

const LEVELS = ["a1", "a2", "b1", "b2", "c1", "c2"] as const

export default async function GrammarPage() {
  const locale = await getLocale()
  const state = (await getJourneyState("a1"))!
  const { region, progress, isAdmin } = state
  const level = getGrammarLevel(region.level, locale)!
  const chapterTitles = Object.fromEntries(level.chapters.map((c) => [c.id, c.title]))

  // The floating "what's next" card.
  const cur = progress.current
  const curStop = cur ? region.stops.find((s) => s.chapterId === cur.chapterId)! : null
  const curChapter = cur ? level.chapters.find((c) => c.id === cur.chapterId)! : null
  let cardTitle = ""
  let cardMeta = ""
  if (cur && curStop && curChapter) {
    if (cur.step === "test") {
      cardTitle = `Examen: ${curChapter.title}`
      cardMeta = `${TEST_QUESTIONS} preguntas · desde 80 % llegas a ${curStop.sight.split(",")[0]}`
    } else {
      cardTitle = curStop.steps[cur.step].map((i) => curChapter.sections[i].title).join(" · ")
      cardMeta = `${getStepExercises(region.level, cur.chapterId, cur.step).length} ejercicios · ${curChapter.title}`
    }
  }

  return (
    <div className="pb-6 md:p-10">
      <ScrollToCurrent />
      <div className="mx-auto max-w-[440px]">
        {/* Region banner */}
        <div className="flex items-end justify-between gap-3 px-4 pb-4 pt-5 md:px-0">
          <div>
            <div className="font-mono text-[11px] font-bold uppercase tracking-[2px] text-chili-500">
              Tu ruta · Etapa 1 · {region.level.toUpperCase()}
            </div>
            <div className="mt-1 font-display text-[34px] font-extrabold leading-none tracking-tight text-ink-800">
              {region.flag} {region.name}
            </div>
          </div>
          <div className="rounded-full border-2 border-ink-700 bg-white px-3 py-1 font-mono text-xs font-extrabold text-ink-800">
            🎫 {progress.stamps} / {region.stops.length}
          </div>
        </div>

        {/* The map */}
        <div className="overflow-hidden border-y-2 border-ink-700 md:rounded-[24px] md:border-2 md:shadow-[0_6px_0_var(--ink-700)]">
          <JourneyMap region={region} progress={progress} chapterTitles={chapterTitles} isAdmin={isAdmin} />
        </div>

        {/* Border crossing to the next region */}
        {region.next && (
          <div className="px-4 pt-5 md:px-0">
            {progress.complete || isAdmin ? (
              <Link
                href={`/grammar/${region.next.level}`}
                className="block rounded-[20px] border-[3px] border-jade-500 bg-white p-5 text-center shadow-[0_4px_0_var(--jade-600)]"
              >
                <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-jade-600">
                  Frontera abierta · {region.next.level.toUpperCase()}
                </div>
                <div className="mt-1 font-display text-xl font-extrabold text-ink-800">
                  {region.next.flag} {region.next.name}
                </div>
                <div className="mt-1 text-sm text-ink-500">{region.next.teaser}</div>
              </Link>
            ) : (
              <div className="rounded-[20px] border-2 border-dashed border-ink-200 bg-white/70 p-5 text-center">
                <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-ink-400">
                  🔒 Frontera · {region.next.level.toUpperCase()}
                </div>
                <div className="mt-1 font-display text-xl font-extrabold text-ink-700">
                  {region.next.flag} {region.next.name}
                </div>
                <div className="mt-1 text-sm text-ink-400">
                  Termina los {region.stops.length} exámenes de {region.name} para cruzar.
                </div>
              </div>
            )}
          </div>
        )}

        {isAdmin && (
          <div className="px-4 pt-5 md:px-0">
            <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-ink-400">
              Admin · todos los niveles
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              {LEVELS.map((l) => (
                <Link key={l} href={`/grammar/${l}`}>
                  <Badge color="cielo" variant="soft" size="md">{l.toUpperCase()}</Badge>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* What's next — floats above the tab bar while scrolling the map */}
        <div className="sticky bottom-[calc(6.75rem+env(safe-area-inset-bottom))] z-10 px-3 pt-4 md:bottom-6 md:px-0">
          {cur ? (
            <div className="rounded-[20px] border-[3px] border-chili-500 bg-white px-4 py-3 shadow-[0_4px_0_var(--chili-700)]">
              <div className="font-mono text-[11px] font-extrabold uppercase tracking-wider text-chili-600">
                Cap. {cur.chapterId + 1} ·{" "}
                {cur.step === "test" ? "Examen" : `Etapa ${cur.step + 1} de ${curStop!.steps.length}`}
              </div>
              <div className="mt-0.5 line-clamp-1 font-display text-lg font-extrabold leading-tight text-ink-800">
                {cardTitle}
              </div>
              <div className="mt-1 line-clamp-1 text-[13px] text-ink-500">{cardMeta}</div>
              <Link
                href={`/grammar/${region.level}/${cur.chapterId}/${cur.step}`}
                className="mt-2.5 flex w-full items-center justify-center rounded-[14px] bg-chili-500 py-2.5 font-display text-base font-bold text-white shadow-[0_4px_0_var(--chili-700)] active:translate-y-1 active:shadow-none"
              >
                ¡Dale!
              </Link>
            </div>
          ) : (
            <div className="rounded-[20px] border-[3px] border-jade-500 bg-white p-4 text-center shadow-[0_4px_0_var(--jade-600)]">
              <div className="font-marker text-2xl text-jade-600">¡{region.name} es tuyo!</div>
              <div className="mt-1 text-sm text-ink-500">Todos los sellos conseguidos. ¡Chingón!</div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
