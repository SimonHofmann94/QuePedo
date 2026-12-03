"use client"

import { useRef, useState, type CSSProperties } from "react"

export interface Karteikarte {
  front: string
  back: string
  /** Small line under the answer: an example sentence or a usage note. */
  extra?: string
  /** Show `extra` as a quoted example rather than a note. */
  quote?: boolean
}

export interface Stapel {
  id: string
  label: string
  /** Token colour family for the deck, e.g. "chili" or "jade". */
  tone: "chili" | "jade"
  cards: Karteikarte[]
}

const face: CSSProperties = { backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden" }

/** Ruled index card: a coloured header line, blue rules below. */
function ruled(tone: Stapel["tone"]): CSSProperties {
  return {
    backgroundColor: "white",
    backgroundImage: [
      `linear-gradient(180deg, transparent 0 54px, var(--${tone}-400) 54px 56px, transparent 56px)`,
      "repeating-linear-gradient(180deg, transparent 0 27px, color-mix(in srgb, var(--cielo-300) 45%, transparent) 27px 28px)",
    ].join(", "),
    backgroundPosition: "0 0, 0 56px",
  }
}

export function Karteikarten({ stapel }: { stapel: Stapel[] }) {
  const decks = stapel.filter((s) => s.cards.length > 0)
  const [deckId, setDeckId] = useState(decks[0]?.id)
  const [index, setIndex] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const touchX = useRef<number | null>(null)

  const deck = decks.find((d) => d.id === deckId) ?? decks[0]
  if (!deck) return null
  const card = deck.cards[index]
  const n = deck.cards.length

  const go = (step: number) => {
    setFlipped(false)
    setIndex((i) => (i + step + n) % n)
  }
  const pick = (id: string) => {
    setDeckId(id)
    setIndex(0)
    setFlipped(false)
  }

  return (
    <div className="mt-4">
      {decks.length > 1 ? (
        <div role="tablist" className="inline-flex rounded-[14px] border-2 border-ink-700 bg-white p-1">
          {decks.map((d) => {
            const on = d.id === deck.id
            return (
              <button
                key={d.id}
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => pick(d.id)}
                className={`rounded-[10px] px-4 py-1.5 text-sm font-bold transition-colors ${
                  on ? (d.tone === "chili" ? "bg-chili-500 text-white" : "bg-jade-500 text-white") : "text-ink-500"
                }`}
              >
                {d.label}
                <span className="ml-1.5 font-mono text-[11px] opacity-70">{d.cards.length}</span>
              </button>
            )
          })}
        </div>
      ) : null}

      <div className="mx-auto mt-5 max-w-[440px]">
        {/* The deck: two cards peeking out behind the current one */}
        <div className="relative" style={{ perspective: "1200px" }}>
          {n > 2 ? (
            <div aria-hidden className="absolute inset-0 translate-x-2 translate-y-3 rotate-[3deg] rounded-[14px] border-2 border-ink-700 bg-white" />
          ) : null}
          {n > 1 ? (
            <div aria-hidden className="absolute inset-0 -translate-x-1 translate-y-1.5 -rotate-[2deg] rounded-[14px] border-2 border-ink-700 bg-white" />
          ) : null}

          <button
            type="button"
            onClick={() => setFlipped((f) => !f)}
            onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
            onTouchEnd={(e) => {
              const start = touchX.current
              touchX.current = null
              if (start == null) return
              const dx = e.changedTouches[0].clientX - start
              if (Math.abs(dx) > 50) {
                e.preventDefault()
                go(dx < 0 ? 1 : -1)
              }
            }}
            aria-label={flipped ? `${card.front}: ${card.back}` : `${card.front}. Toca para ver la respuesta`}
            className="relative block aspect-[5/3] w-full text-left transition-transform duration-500 [transform-style:preserve-3d]"
            style={{ transform: flipped ? "rotateY(180deg)" : undefined }}
          >
            {/* Front: the word */}
            <span
              className="absolute inset-0 flex flex-col rounded-[14px] border-2 border-ink-700 px-5 pt-4 shadow-[0_5px_0_0_var(--ink-700)]"
              style={{ ...face, ...ruled(deck.tone) }}
            >
              <span className="flex items-center justify-between font-mono text-[10px] font-bold uppercase tracking-[1.5px]">
                <span className={deck.tone === "chili" ? "text-chili-600" : "text-jade-600"}>{deck.label}</span>
                <span className="text-ink-400">
                  {index + 1} / {n}
                </span>
              </span>
              <span className="grid flex-1 place-items-center pb-6 text-center font-display text-[clamp(26px,8vw,38px)] font-extrabold leading-tight tracking-tight text-ink-800">
                {card.front}
              </span>
              <span className="absolute inset-x-0 bottom-3 text-center font-mono text-[10px] uppercase tracking-[1.5px] text-ink-400">
                Toca para voltear ↻
              </span>
            </span>

            {/* Back: the meaning */}
            <span
              className="absolute inset-0 flex flex-col rounded-[14px] border-2 border-ink-700 px-5 pt-4 shadow-[0_5px_0_0_var(--ink-700)]"
              style={{ ...face, ...ruled(deck.tone), transform: "rotateY(180deg)" }}
            >
              <span className="font-display text-lg font-bold leading-tight text-ink-800">{card.front}</span>
              <span className="flex flex-1 flex-col justify-center gap-2 pb-4 pt-4">
                <span className="text-[17px] font-semibold leading-snug text-ink-700">{card.back}</span>
                {card.extra ? (
                  card.quote ? (
                    <span className={`text-sm italic leading-snug ${deck.tone === "chili" ? "text-chili-700" : "text-jade-700"}`}>
                      «{card.extra}»
                    </span>
                  ) : (
                    <span className="font-mono text-[11px] leading-snug text-ink-400">{card.extra}</span>
                  )
                ) : null}
              </span>
            </span>
          </button>
        </div>

        <div className="mt-6 flex items-center justify-between">
          <button
            type="button"
            onClick={() => go(-1)}
            aria-label="Tarjeta anterior"
            className="grid h-11 w-11 place-items-center rounded-[14px] border-2 border-ink-700 bg-white text-lg font-bold shadow-[0_4px_0_0_var(--ink-700)] active:translate-y-[4px] active:shadow-none"
          >
            ‹
          </button>
          <div className="flex gap-1.5" aria-hidden>
            {deck.cards.map((c, i) => (
              <span
                key={c.front}
                className={`h-2 rounded-full transition-all ${
                  i === index ? `w-5 ${deck.tone === "chili" ? "bg-chili-500" : "bg-jade-500"}` : "w-2 bg-ink-200"
                }`}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={() => go(1)}
            aria-label="Tarjeta siguiente"
            className={`grid h-11 w-11 place-items-center rounded-[14px] border-2 border-ink-700 text-lg font-bold text-white shadow-[0_4px_0_0_var(--ink-700)] active:translate-y-[4px] active:shadow-none ${
              deck.tone === "chili" ? "bg-chili-500" : "bg-jade-500"
            }`}
          >
            ›
          </button>
        </div>
      </div>
    </div>
  )
}
