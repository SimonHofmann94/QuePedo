import Link from "next/link"
import { notFound, redirect } from "next/navigation"
import { ArrowLeft } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { getChapter, getJourney } from "@chingon/shared"
import { GrammarBlock as Block } from "@/components/features/grammar/GrammarBlocks"
import { getLocale } from "next-intl/server"
import { getReachedChapters, isGrammarLevelOpen } from "@/lib/grammarJourney"
import { ChapterExercises } from "./ChapterExercises"
import { isFreeGrammarLevel, isUserPremium } from "@/lib/premium"
import { getChapterSession } from "@/lib/grammarPool"

const LEVEL_COLOR: Record<string, "chili" | "rosa" | "jade" | "cielo" | "maiz" | "jacaranda"> = {
  a1: "chili", a2: "jade", b1: "cielo", b2: "maiz", c1: "jacaranda", c2: "rosa",
}

export default async function GrammarChapterPage({
  params,
}: {
  params: Promise<{ level: string; chapter: string }>
}) {
  const { level, chapter } = await params
  const chapterId = parseInt(chapter, 10)
  if (isNaN(chapterId)) notFound()

  // Later levels open once the A1 journey is done; on the journey, only
  // chapters already reached on the map can be re-read (admins: all).
  if (!(await isGrammarLevelOpen(level))) redirect("/grammar?view=capitulos")
  if (!(await getReachedChapters(level, [chapterId])).has(chapterId)) redirect(`/grammar/${level.toLowerCase()}`)

  const locale = await getLocale()
  const data = getChapter(level, chapterId, locale)
  if (!data) notFound()

  // Premium gate — redirect to level page (which renders the lock card)
  if (!isFreeGrammarLevel(level)) {
    const premium = await isUserPremium()
    if (!premium) redirect(`/grammar/${level.toLowerCase()}`)
  }

  // Bundle ∪ DB pool (027), unseen items first. A fresh set every visit.
  const session = await getChapterSession(level, chapterId)
  const family = LEVEL_COLOR[level.toLowerCase()] ?? "chili"

  return (
    <div className="p-6 md:p-10">
      <div className="mx-auto max-w-3xl">
        <Link
          href={`/grammar/${level.toLowerCase()}`}
          className="mb-6 inline-flex items-center gap-2 text-ink-500 transition-colors hover:text-ink-800"
        >
          <ArrowLeft className="h-5 w-5" />
          <span className="font-mono text-xs uppercase tracking-wider">Volver a capítulos</span>
        </Link>

        <div className="mb-6 flex flex-wrap items-baseline gap-3">
          <Badge color={family} variant="soft" size="md">
            {level.toUpperCase()} · Cap. {chapterId + 1}
          </Badge>
          {getJourney(level) && (
            <Link href="/grammar" className="font-mono text-[11px] font-bold uppercase tracking-wider text-chili-600">
              🗺️ Ver en el mapa
            </Link>
          )}
        </div>
        <h1 className="font-display text-3xl font-extrabold leading-tight tracking-tight text-ink-800 md:text-4xl">
          {data.title}
        </h1>

        {/* Lesson sections */}
        <div className="mt-8 space-y-8">
          {data.sections.map((section) => (
            <section key={section.id}>
              <h2 className="font-display text-xl font-bold tracking-tight text-ink-800">
                {section.title}
              </h2>
              <div className="mt-4 space-y-4">
                {section.blocks.map((block, i) => (
                  <Block key={i} block={block} />
                ))}
              </div>
            </section>
          ))}
        </div>

        {/* Exercises */}
        {session.questions.length > 0 ? (
          <div className="mt-12 rounded-[24px] border border-ink-100 bg-white p-6 shadow-sm md:p-8">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="font-display text-2xl font-extrabold tracking-tight text-ink-800">
                ¡Practica!
              </h2>
              <Badge color="maiz" variant="solid" size="sm">
                {session.poolSize > session.questions.length
                  ? `${session.questions.length} de ${session.poolSize}`
                  : `${session.questions.length} ejercicios`}
              </Badge>
            </div>
            <ChapterExercises
              exercises={session.questions}
              level={level.toLowerCase()}
              chapterId={chapterId}
            />
          </div>
        ) : (
          <div className="mt-12 rounded-[20px] border-2 border-dashed border-ink-200 bg-card p-8 text-center">
            <div className="text-3xl">🌶</div>
            <div className="mt-3 font-display text-lg font-bold text-ink-800">
              Cocinando los ejercicios…
            </div>
            <div className="mt-1 text-sm text-ink-500">
              Este capítulo aún no se ha generado. Corre{" "}
              <code className="rounded bg-ink-100 px-1 font-mono text-[12px]">
                npm run build:grammar-exercises
              </code>{" "}
              y vuelve.
            </div>
          </div>
        )}

        <div className="mt-8 flex justify-end">
          <Link href={`/grammar/${level.toLowerCase()}`}>
            <Button variant="ghost">← Otro capítulo</Button>
          </Link>
        </div>
      </div>
    </div>
  )
}
