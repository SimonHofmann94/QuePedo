"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { recordJourneyAttempt, type JourneyAttemptResult } from "@/actions/journey"

export interface JourneyFinish {
  level: string
  chapterId: number
  step: number | "test"
  /** Score needed to pass (70 steps, 80 tests). The DB decides; this is for the copy. */
  passPct: number
  mapHref: string
  nextHref: string
  nextLabel: string
  /** Chapter tests only: the sight the learner arrives at. */
  arrival?: { sight: string; stickerUrl: string; fact?: string; unlocked?: string }
}

const PAPEL = ["chili", "rosa", "jade", "cielo", "maiz", "jacaranda", "chili", "rosa"]

export function JourneyResult({ correct, total, journey }: { correct: number; total: number; journey: JourneyFinish }) {
  const pct = Math.round((correct / Math.max(1, total)) * 100)
  const [saved, setSaved] = useState<JourneyAttemptResult | null>(null)
  const sent = useRef(false)

  useEffect(() => {
    if (sent.current) return
    sent.current = true
    recordJourneyAttempt({
      level: journey.level,
      chapterId: journey.chapterId,
      step: journey.step,
      correct,
      total: Math.max(1, total),
    })
      .then(setSaved)
      .catch(() => setSaved({ ok: false, pct, error: "No se pudo guardar tu progreso" }))
  }, [journey, correct, total, pct])

  const passed = saved?.ok ? saved.passed : pct >= journey.passPct
  const isTest = journey.step === "test"

  if (passed && isTest && journey.arrival) {
    const a = journey.arrival
    return (
      <div className="flex flex-col items-center text-center">
        <div className="flex w-full justify-center gap-1.5">
          {PAPEL.map((c, i) => (
            <span
              key={i}
              className="h-7 w-8"
              style={{
                background: `var(--${c}-400)`,
                clipPath: "polygon(0 0,100% 0,100% 70%,75% 100%,50% 75%,25% 100%,0 70%)",
              }}
            />
          ))}
        </div>
        <div className="mt-4 font-mono text-[11px] font-bold uppercase tracking-wider text-jade-600">
          Examen aprobado · {correct} / {total}
        </div>
        <div className="mt-1 font-marker text-3xl leading-tight text-chili-600">¡Llegaste a {a.sight}!</div>
        <div className="relative mt-4">
          {/* eslint-disable-next-line @next/next/no-img-element -- static sticker, already sized */}
          <img src={a.stickerUrl} alt={a.sight} width={220} height={220} className="h-[220px] w-[220px] object-contain" />
          <div className="absolute -right-6 top-2 rotate-[-14deg] rounded-[10px] border-[3px] border-rosa-500 bg-white/80 px-3 py-1 font-mono text-lg font-extrabold tracking-[2px] text-rosa-500">
            APROBADO
            <div className="text-[10px] tracking-wider">
              {journey.level.toUpperCase()} · CAP. {journey.chapterId + 1} · {pct} %
            </div>
          </div>
        </div>
        {a.fact && <p className="mt-4 text-sm leading-relaxed text-ink-500">{a.fact}</p>}
        {a.unlocked && (
          <div className="mt-4 w-full rounded-[14px] border border-jade-200 bg-jade-50 px-4 py-2.5 text-sm text-jade-700">
            🔓 Nuevo: <b>{a.unlocked}</b>
          </div>
        )}
        <SaveError saved={saved} />
        <div className="mt-4 w-full">
          <NextButton saved={saved} journey={journey} />
        </div>
        <Link href={journey.mapHref} className="mt-3 text-sm font-semibold text-ink-500">
          Volver al mapa
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-5 text-center">
      <div
        className="mx-auto inline-flex h-24 w-24 items-center justify-center rounded-full bg-white text-5xl"
        style={{ boxShadow: `0 6px 0 var(--${passed ? "jade" : "rosa"}-500)` }}
      >
        {passed ? "🏆" : "📚"}
      </div>
      <div>
        <div className="font-display text-4xl font-extrabold text-ink-800">{pct}%</div>
        <div className="mt-1 text-sm text-ink-500">{correct} / {total} correctas</div>
        <div className={`mt-3 font-marker text-xl ${passed ? "text-jade-600" : "text-rosa-600"}`}>
          {passed
            ? isTest ? "¡Examen aprobado!" : "¡Órale! Etapa superada."
            : `¡No te rajes! Necesitas ${journey.passPct} % para seguir.`}
        </div>
      </div>
      <SaveError saved={saved} />
      {passed ? (
        <div className="flex flex-col gap-3">
          <NextButton saved={saved} journey={journey} />
          <Link href={journey.mapHref} className="text-sm font-semibold text-ink-500">
            Volver al mapa
          </Link>
        </div>
      ) : (
        <div className="flex gap-3">
          <Link
            href={journey.mapHref}
            className="flex flex-1 items-center justify-center rounded-[14px] border-2 border-ink-200 bg-white py-3 font-display text-sm font-bold text-ink-700"
          >
            Al mapa
          </Link>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="flex flex-1 items-center justify-center rounded-[14px] bg-chili-500 py-3 font-display text-sm font-bold text-white shadow-[0_4px_0_var(--chili-700)] active:translate-y-1 active:shadow-none"
          >
            Otra vez
          </button>
        </div>
      )}
    </div>
  )
}

function SaveError({ saved }: { saved: JourneyAttemptResult | null }) {
  if (!saved || saved.ok) return null
  return (
    <div className="w-full rounded-[14px] border border-rosa-200 bg-rosa-50 px-4 py-2.5 text-sm text-rosa-700">
      ¡Ay, no! {saved.error}.
    </div>
  )
}

/** Waits for the save: the next node only opens once the pass is recorded. */
function NextButton({ saved, journey }: { saved: JourneyAttemptResult | null; journey: JourneyFinish }) {
  const cls =
    "flex w-full items-center justify-center rounded-[14px] py-3 font-display text-base font-bold text-white"
  if (!saved) return <div className={`${cls} bg-ink-300`}>Cocinando…</div>
  return (
    <Link
      href={saved.ok ? journey.nextHref : journey.mapHref}
      className={`${cls} bg-chili-500 shadow-[0_4px_0_var(--chili-700)] active:translate-y-1 active:shadow-none`}
    >
      {saved.ok ? `Ándale → ${journey.nextLabel}` : "Volver al mapa"}
    </Link>
  )
}
