import Link from "next/link"
import { getLocale } from "next-intl/server"
import { getGrammarLevel, getStepExercises, TEST_QUESTIONS } from "@chingon/shared"
import { JourneyMap } from "@/components/features/grammar/journey/JourneyMap"
import { ScrollToCurrent } from "@/components/features/grammar/journey/ScrollToCurrent"
import { getJourneyState } from "@/lib/grammarJourney"
import { isUserPremium } from "@/lib/premium"
import { GrammarLevelsOverview, type LevelStatus } from "@/components/features/grammar/GrammarLevelsOverview"

const LEVELS = ["a1", "a2", "b1", "b2", "c1", "c2"] as const

/** "Mapa | Capítulos" switch at the top of /grammar. */
function ViewToggle({ view }: { view: "mapa" | "capitulos" }) {
  const tab = (active: boolean) =>
    `flex-1 rounded-full py-2 text-center font-display text-sm font-bold transition-colors ${
      active ? "bg-ink-700 text-white" : "text-ink-600 hover:text-ink-800"
    }`
  return (
    <div className="flex gap-1 rounded-full border-2 border-ink-700 bg-white p-1">
      <Link href="/grammar" className={tab(view === "mapa")}>🗺️ Mapa</Link>
      <Link href="/grammar?view=capitulos" className={tab(view === "capitulos")}>📖 Capítulos</Link>
    </div>
  )
}

export default async function GrammarPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>
}) {
  const view = (await searchParams).view === "capitulos" ? "capitulos" : "mapa"
  const locale = await getLocale()
  const state = (await getJourneyState("a1"))!
  const { region, progress, isAdmin } = state

  if (view === "capitulos") {
    const premium = await isUserPremium()
    const a1Progress = Math.round((progress.stamps / region.stops.length) * 100)
    const laterOpen = progress.complete || isAdmin
    const status: Record<string, LevelStatus> = Object.fromEntries(
      LEVELS.map((l) => [
        l,
        l === "a1"
          ? { open: true, progress: a1Progress, current: !progress.complete }
          : { open: laterOpen, progress: null, current: l === "a2" && progress.complete },
      ]),
    )
    return (
      <div className="p-4 md:p-10">
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto mb-6 max-w-[440px]">
            <ViewToggle view={view} />
          </div>
          <div className="mb-6">
            <div className="font-mono text-[11px] font-bold uppercase tracking-[2px] text-chili-500">Tu ruta</div>
            <div className="mt-1 font-display text-[40px] font-extrabold leading-none tracking-tight text-ink-800 md:text-5xl">
              Gramática
            </div>
            <div className="mt-2 max-w-xl text-[15px] text-ink-500">
              Todo lo que ya desbloqueaste, para repasar cuando quieras.
            </div>
          </div>
          <GrammarLevelsOverview status={status} premium={premium} />
        </div>
      </div>
    )
  }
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
        <div className="px-4 pt-4 md:px-0 md:pt-0">
          <ViewToggle view={view} />
        </div>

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
