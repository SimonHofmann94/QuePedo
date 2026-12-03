// "Capítulos" view of /grammar: the six CEFR levels as cards, as before the
// journey map, but with real progress and locks. A1 progress = stamps on the
// map; later levels open once A1 is complete (admins: always).
import Link from "next/link"
import { Badge } from "@/components/ui/badge"
import { ProgressBar } from "@/components/ui/progress"
import { LockIcon } from "@/components/ui/icons"
import { TalaveraTile } from "@/components/ui/motifs"
import { isFreeGrammarLevel } from "@/lib/premium"

const LEVELS = [
  { code: "A1", label: "Principiante", desc: "Saludos, verbos regulares, pronombres", color: "var(--chili-500)", badge: "chili" },
  { code: "A2", label: "Elemental", desc: "Pretérito, futuro, objetos directos", color: "var(--jade-500)", badge: "jade" },
  { code: "B1", label: "Intermedio", desc: "Subjuntivo, condicional, por/para", color: "var(--cielo-500)", badge: "cielo" },
  { code: "B2", label: "Alto", desc: "Subjuntivo imperfecto, voz pasiva", color: "var(--maiz-400)", badge: "maiz" },
  { code: "C1", label: "Avanzado", desc: "Matices, registros, expresiones", color: "var(--jacaranda-500)", badge: "jacaranda" },
  { code: "C2", label: "Maestría", desc: "Fluidez nativa, literatura, dialectos", color: "var(--rosa-500)", badge: "rosa" },
] as const

export interface LevelStatus {
  open: boolean
  /** 0–100, or null where we don't track it yet. */
  progress: number | null
  current: boolean
}

export function GrammarLevelsOverview({
  status,
  premium,
}: {
  status: Record<string, LevelStatus>
  premium: boolean
}) {
  return (
    <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
      {LEVELS.map((l) => {
        const s = status[l.code.toLowerCase()] ?? { open: false, progress: null, current: false }
        const locked = !s.open
        const done = s.progress === 100
        const isPremiumOnly = !locked && !isFreeGrammarLevel(l.code) && !premium
        const cardClass = `relative block min-h-[220px] overflow-hidden rounded-[20px] p-6 transition-shadow ${
          locked
            ? "border border-ink-100 bg-ink-50 opacity-60"
            : s.current
              ? "border-[3px] bg-white"
              : "border border-ink-100 bg-white shadow-sm hover:shadow-md"
        }`
        const cardStyle = s.current && !locked ? { borderColor: l.color, boxShadow: `0 6px 0 ${l.color}` } : undefined
        const content = (
          <>
            {!locked && (
              <div className="pointer-events-none absolute -right-8 -top-8 opacity-[0.08]">
                <TalaveraTile size={120} />
              </div>
            )}
            <div className="relative mb-4 flex items-start justify-between">
              <div
                className="flex h-14 w-14 items-center justify-center rounded-[16px] font-display text-2xl font-extrabold text-white"
                style={{
                  background: locked ? "var(--ink-200)" : l.color,
                  boxShadow: locked ? "none" : "0 4px 0 rgba(0,0,0,.15)",
                }}
              >
                {locked ? <LockIcon size={22} /> : l.code}
              </div>
              {done && <Badge color="jade" variant="solid" size="sm">✓ Completo</Badge>}
              {s.current && !done && <Badge color="maiz" variant="solid" size="sm">⚡ Ahora</Badge>}
              {isPremiumOnly && (
                <Badge color="maiz" variant="solid" size="sm">
                  <LockIcon size={11} /> Premium
                </Badge>
              )}
            </div>
            <div className="font-display text-2xl font-bold tracking-tight text-ink-800">Nivel {l.code}</div>
            <div className="mt-1 text-sm font-semibold text-ink-600">{l.label}</div>
            <div className="mt-2 text-xs leading-snug text-ink-500">{l.desc}</div>
            <div className="mt-4">
              {s.progress !== null ? (
                <>
                  <ProgressBar value={s.progress} color={l.color} height={8} />
                  <div className="mt-1.5 font-mono text-[11px] font-semibold text-ink-500">
                    {s.progress}% · {done ? "¡ya lo dominas!" : "sigue así"}
                  </div>
                </>
              ) : (
                <div className="font-mono text-[11px] font-semibold text-ink-500">
                  {locked ? "Termina A1 para abrirlo" : "empezar →"}
                </div>
              )}
            </div>
          </>
        )
        return locked ? (
          <div key={l.code} className={cardClass}>{content}</div>
        ) : (
          <Link key={l.code} href={`/grammar/${l.code.toLowerCase()}`} className={cardClass} style={cardStyle}>
            {content}
          </Link>
        )
      })}
    </div>
  )
}
