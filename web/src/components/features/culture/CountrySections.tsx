"use client"

import { useEffect, useRef, useState, type ReactNode } from "react"
import { Badge } from "@/components/ui/badge"
import { TalaveraTile } from "@/components/ui/motifs"
import { SelectableMap } from "@/components/features/culture/map/SelectableMap"
import Image from "next/image"
import { CultureFigure, PhotoCredit, type FlatImage } from "@/components/features/culture/CultureImage"
import { Corkboard, Polaroid } from "@/components/features/culture/Pinboard"
import { Karteikarten } from "@/components/features/culture/Karteikarten"
import { Mesa, type MesaDish } from "@/components/features/culture/mesa/Mesa"

/** All strings are already localized on the server — components see plain text. */
export interface CountrySectionsProps {
  /** Server-rendered <CountryMap> for "Qué visitar". */
  sightsMap: ReactNode
  capital: string
  population: string
  intro: string
  funFact: string
  slang: { term: string; meaning: string; example?: string }[]
  vocabulary: { es: string; translation: string; note?: string }[]
  sights: { name: string; description: string; emoji: string; image?: FlatImage }[]
  food: MesaDish[]
  festivals: { name: string; when: string; description: string; image?: FlatImage }[]
  etiquette: { title: string; text: string }[]
}

/** Section id → rail label. Order here is the order down the page. */
const RAIL = [
  { id: "retrato", label: "Retrato" },
  { id: "habla", label: "Así se habla" },
  { id: "visitar", label: "Qué visitar" },
  { id: "mesa", label: "A la mesa" },
  { id: "fiestas", label: "Fiestas" },
  { id: "maneras", label: "Buenas maneras" },
] as const

function SectionHead({
  eyebrow,
  title,
  tone,
}: {
  eyebrow: string
  title: string
  tone: string
}) {
  return (
    <>
      <div className={`font-mono text-[11px] font-bold uppercase tracking-[2px] ${tone}`}>
        {eyebrow}
      </div>
      <h2 className="mt-1 font-display text-[28px] font-extrabold tracking-tight text-ink-800">
        {title}
      </h2>
    </>
  )
}

export function CountrySections({
  sightsMap,
  capital,
  population,
  intro,
  funFact,
  slang,
  vocabulary,
  sights,
  food,
  festivals,
  etiquette,
}: CountrySectionsProps) {
  // Sections with no data are omitted entirely — every v2 field is optional and
  // legacy countries still render with just the first three.
  const present = RAIL.filter((s) => {
    if (s.id === "mesa") return food.length > 0
    if (s.id === "fiestas") return festivals.length > 0
    if (s.id === "maneras") return etiquette.length > 0
    if (s.id === "visitar") return sights.length > 0
    return true
  })

  const [active, setActive] = useState<string>(present[0]?.id ?? "retrato")
  const railRef = useRef<HTMLDivElement>(null)
  // A hash can name a tab this country does not have; fall back to the first.
  const current = present.some((s) => s.id === active) ? active : (present[0]?.id ?? "retrato")

  // Deep links: /culture/mx#mesa opens straight on that tab.
  useEffect(() => {
    const fromHash = () => {
      const id = window.location.hash.slice(1)
      if (RAIL.some((s) => s.id === id)) setActive(id)
    }
    fromHash()
    window.addEventListener("hashchange", fromHash)
    return () => window.removeEventListener("hashchange", fromHash)
  }, [])

  const open = (id: string) => {
    setActive(id)
    window.history.replaceState(null, "", `#${id}`)
    // If the reader had scrolled down a long tab, start the new one at its top.
    const rail = railRef.current
    if (rail && rail.getBoundingClientRect().top <= 1) {
      window.scrollTo({ top: window.scrollY + rail.parentElement!.getBoundingClientRect().top - 8 })
    }
  }

  // Keep the active tab in view when the bar overflows on narrow screens.
  useEffect(() => {
    railRef.current
      ?.querySelector<HTMLElement>(`[data-rail="${current}"]`)
      ?.scrollIntoView({ block: "nearest", inline: "nearest" })
  }, [current])

  return (
    <>
      <div
        ref={railRef}
        role="tablist"
        className="sticky top-0 z-20 -mx-6 mb-2 flex gap-1 overflow-x-auto border-b border-ink-100 bg-bg/85 px-6 py-2.5 backdrop-blur-md md:-mx-10 md:px-10"
      >
        {present.map((s) => (
          <button
            key={s.id}
            type="button"
            role="tab"
            data-rail={s.id}
            aria-selected={current === s.id}
            aria-controls={s.id}
            onClick={() => open(s.id)}
            className={`shrink-0 rounded-full border-2 px-3.5 py-1.5 font-mono text-[11px] font-bold uppercase tracking-[1.5px] transition-colors ${
              current === s.id
                ? "border-ink-800 bg-ink-800 text-white"
                : "border-transparent text-ink-400 hover:bg-masa-100 hover:text-ink-700"
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      {/* ── Retrato ─────────────────────────────────────────────── */}
      <section id="retrato" role="tabpanel" hidden={current !== "retrato"} className="scroll-mt-20 pt-6">
        <div className="relative overflow-hidden rounded-[24px] border border-ink-100 bg-white p-6 shadow-sm md:p-8">
          <div className="pointer-events-none absolute -right-10 -top-10 opacity-[0.06]">
            <TalaveraTile size={160} />
          </div>
          <div className="relative flex flex-wrap gap-2">
            <Badge color="cielo" variant="soft" size="md">
              🏛 {capital}
            </Badge>
            <Badge color="jade" variant="soft" size="md">
              👥 {population}
            </Badge>
          </div>
          <p className="relative mt-4 text-[15px] leading-relaxed text-ink-700">{intro}</p>
        </div>

        <div className="mt-5 rounded-[16px] border-l-4 border-maiz-400 bg-maiz-50 p-5">
          <div className="mb-1 font-mono text-[11px] font-bold uppercase tracking-wider text-maiz-600">
            💡 Dato curioso
          </div>
          <p className="text-[14px] leading-relaxed text-ink-700">{funFact}</p>
        </div>
      </section>

      {/* ── Así se habla ────────────────────────────────────────── */}
      <section id="habla" role="tabpanel" hidden={current !== "habla"} className="scroll-mt-20 pt-6">
        <SectionHead eyebrow="Slang y palabras" title="Así se habla" tone="text-chili-500" />
        <Karteikarten
          stapel={[
            {
              id: "slang",
              label: "Slang",
              tone: "chili",
              cards: slang.map((x) => ({ front: x.term, back: x.meaning, extra: x.example, quote: true })),
            },
            {
              id: "vocabulario",
              label: "Vocabulario",
              tone: "jade",
              cards: vocabulary.map((v) => ({ front: v.es, back: v.translation, extra: v.note })),
            },
          ]}
        />
      </section>

      {/* ── Qué visitar ─────────────────────────────────────────── */}
      {sights.length > 0 ? (
        <section id="visitar" role="tabpanel" hidden={current !== "visitar"} className="scroll-mt-20 pt-6">
          <SectionHead eyebrow="Lugares" title="Qué visitar" tone="text-cielo-600" />
          <SelectableMap className="mt-4 overflow-hidden rounded-[24px] border-2 border-ink-700 bg-cielo-100 shadow-[0_5px_0_0_var(--ink-700)] md:mx-auto md:max-w-xl">
            {sightsMap}
          </SelectableMap>
          <Corkboard className="mt-8">
            <div className="grid gap-x-6 gap-y-8 pt-2 sm:grid-cols-2 lg:grid-cols-3">
              {sights.map((s, i) => (
                <article key={s.name} className="reveal group">
                  <Polaroid index={i} tilt={0.5}>
                    {s.image ? (
                      <div className="relative aspect-[4/3] w-full overflow-hidden bg-masa-100">
                        <Image
                          src={s.image.url}
                          alt={s.image.alt}
                          fill
                          sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 90vw"
                          className="object-cover"
                        />
                      </div>
                    ) : (
                      <div className="flex aspect-[4/3] w-full items-center justify-center bg-cielo-100 text-[56px]">
                        {s.emoji}
                      </div>
                    )}
                    <div className="px-1.5 pb-4 pt-3">
                      <div className="flex items-start gap-2">
                        <span className="text-[20px] leading-[1.2]">{s.emoji}</span>
                        <h3 className="font-marker text-[19px] leading-tight text-ink-800">{s.name}</h3>
                      </div>
                      <p className="mt-2 text-sm leading-relaxed text-ink-500">{s.description}</p>
                      {s.image ? <PhotoCredit image={s.image} tone="light" className="mt-3 block" /> : null}
                    </div>
                  </Polaroid>
                </article>
              ))}
            </div>
          </Corkboard>
        </section>
      ) : null}

      {/* ── A la mesa ───────────────────────────────────────────── */}
      {food.length > 0 ? (
        <section id="mesa" role="tabpanel" hidden={current !== "mesa"} className="scroll-mt-20 pt-6">
          <SectionHead eyebrow="Comida" title="A la mesa" tone="text-maiz-600" />
          {food.some((d) => d.illustration) ? (
            <Mesa dishes={food} />
          ) : (
            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {food.map((d) => (
                <article
                  key={d.name}
                  className="reveal overflow-hidden rounded-[16px] border border-maiz-200 bg-white pb-5 shadow-sm"
                >
                  {d.image ? <CultureFigure image={d.image} /> : null}
                  <div className={`px-5 ${d.image ? "pt-3" : "pt-5"}`}>
                    <h3 className="font-display text-[17px] font-bold leading-tight text-ink-800">
                      {d.name}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-ink-500">{d.description}</p>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      ) : null}

      {/* ── Fiestas ─────────────────────────────────────────────── */}
      {festivals.length > 0 ? (
        <section id="fiestas" role="tabpanel" hidden={current !== "fiestas"} className="scroll-mt-20 pt-6">
          <SectionHead eyebrow="Calendario" title="Fiestas" tone="text-rosa-500" />
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {festivals.map((f) => (
              <article
                key={f.name}
                className="reveal overflow-hidden rounded-[16px] border border-rosa-200 bg-white pb-5 shadow-sm"
              >
                {f.image ? (
                  <CultureFigure image={f.image} sizes="(min-width: 640px) 50vw, 100vw" />
                ) : null}
                <div className={`px-5 ${f.image ? "pt-3" : "pt-5"}`}>
                  <div className="inline-flex rounded-full bg-rosa-100 px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-rosa-700">
                    {f.when}
                  </div>
                  <h3 className="mt-2 font-display text-[19px] font-bold leading-tight text-ink-800">
                    {f.name}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-500">{f.description}</p>
                </div>
              </article>
            ))}
          </div>
        </section>
      ) : null}

      {/* ── Buenas maneras ──────────────────────────────────────── */}
      {etiquette.length > 0 ? (
        <section id="maneras" role="tabpanel" hidden={current !== "maneras"} className="scroll-mt-20 pb-4 pt-6">
          <SectionHead eyebrow="Costumbres" title="Buenas maneras" tone="text-jacaranda-500" />
          <div className="mt-5 grid gap-3.5 sm:grid-cols-2">
            {etiquette.map((e) => (
              <div
                key={e.title}
                className="reveal rounded-[16px] border border-jacaranda-200 bg-jacaranda-50 p-5"
              >
                <h3 className="font-display text-base font-bold text-ink-800">{e.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-600">{e.text}</p>
              </div>
            ))}
          </div>
        </section>
      ) : null}
    </>
  )
}
