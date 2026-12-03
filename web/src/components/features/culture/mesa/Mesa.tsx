"use client"

import { useState } from "react"
import Image from "next/image"
import { PhotoCredit, type FlatImage } from "@/components/features/culture/CultureImage"

export interface MesaDish {
  name: string
  description: string
  /** Illustrated dish (public path, transparent WebP) — see scripts/generate-dish-images.mjs. */
  illustration?: string
  /** The real photo, shown on the menu card. */
  image?: FlatImage
}

/** Each name card sits a little crooked, like it was set down by hand. */
const CARD_TILT = [-4, 3, -2, 4, -3, 2]

/** Sarape stripes for the runner, repeated down the table. */
const SARAPE =
  "repeating-linear-gradient(180deg, transparent 0 60px, var(--chili-500) 60px 76px, var(--maiz-300) 76px 82px, var(--jade-500) 82px 92px, var(--ink-700) 92px 96px, var(--rosa-500) 96px 108px, var(--cielo-500) 108px 114px, transparent 114px 300px)"

/** Wooden table top: planks with seams and a little grain. */
const WOOD = [
  "repeating-linear-gradient(90deg, transparent 0 calc(20% - 2px), color-mix(in srgb, var(--ink-700) 55%, transparent) calc(20% - 2px) 20%)",
  "repeating-linear-gradient(90deg, color-mix(in srgb, var(--maiz-600) 35%, transparent) 0 20%, transparent 20% 40%)",
  "repeating-linear-gradient(178deg, transparent 0 22px, color-mix(in srgb, var(--maiz-700) 28%, transparent) 22px 23.5px, transparent 23.5px 61px)",
].join(", ")

function shortName(name: string) {
  // "el mole negro" → "Mole negro": the card is a label, the article lives on the menu card.
  const bare = name.replace(/^(el|la|los|las)\s+/i, "")
  return bare.charAt(0).toUpperCase() + bare.slice(1)
}

export function Mesa({ dishes }: { dishes: MesaDish[] }) {
  const [current, setCurrent] = useState(0)
  const dish = dishes[current]
  const go = (step: number) => setCurrent((i) => (i + step + dishes.length) % dishes.length)

  return (
    <div className="mt-5 md:grid md:grid-cols-[minmax(0,1fr)_320px] md:items-start md:gap-6">
      {/* The table */}
      <div
        className="relative overflow-hidden rounded-[24px] border-2 border-ink-700 px-3 pb-8 pt-6 shadow-[0_5px_0_0_var(--ink-700)] sm:px-6"
        style={{ backgroundColor: "var(--maiz-500)", backgroundImage: WOOD }}
      >
        {/* sarape runner down the middle */}
        <div
          aria-hidden
          className="absolute inset-y-0 left-1/2 w-[23%] -translate-x-1/2 border-x-2 border-ink-700"
          style={{ backgroundColor: "var(--masa-50)", backgroundImage: SARAPE }}
        />

        <ul className="relative grid grid-cols-2 gap-x-2 gap-y-2 sm:gap-x-6">
          {dishes.map((d, i) => {
            const on = i === current
            return (
              <li key={d.name} className={i % 2 === 1 ? "translate-y-[38%]" : ""}>
                <button
                  type="button"
                  onClick={() => setCurrent(i)}
                  aria-pressed={on}
                  aria-label={d.name}
                  className="group relative block w-full"
                >
                  <span
                    aria-hidden
                    className={`absolute inset-[2%] rounded-full border-[5px] border-dotted transition-opacity ${on ? "border-maiz-200 opacity-100" : "opacity-0"}`}
                  />
                  <span className="relative block aspect-square w-full transition-transform duration-200 group-hover:scale-[1.03] group-active:scale-[0.97]">
                    {d.illustration ? (
                      <Image
                        src={d.illustration}
                        alt=""
                        fill
                        sizes="(min-width: 768px) 260px, 45vw"
                        className="object-contain p-[7%]"
                      />
                    ) : (
                      <span className="absolute inset-[10%] grid place-items-center rounded-full border-2 border-ink-700 bg-white text-5xl">
                        🍽️
                      </span>
                    )}
                  </span>
                  <span
                    className={`relative -mt-3 inline-block rounded-[8px] border-2 border-ink-700 px-3 py-1 font-marker text-[14px] leading-tight text-ink-800 shadow-[0_3px_0_0_var(--ink-700)] sm:text-base ${on ? "bg-maiz-200" : "bg-white"}`}
                    style={{ rotate: `${CARD_TILT[i % CARD_TILT.length]}deg` }}
                  >
                    {shortName(d.name)}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
        {/* room for the staggered right column */}
        {dishes.length % 2 === 0 ? <div className="h-[18%] min-h-16" /> : null}
      </div>

      {/* The menu card */}
      <article
        aria-live="polite"
        className="relative mt-6 rounded-[16px] border-2 border-ink-700 bg-masa-50 px-5 pb-4 pt-5 shadow-[0_5px_0_0_var(--ink-700)] md:sticky md:top-6 md:mt-0"
        style={{
          backgroundImage:
            "repeating-linear-gradient(180deg, transparent 0 25px, color-mix(in srgb, var(--cielo-300) 35%, transparent) 25px 26px)",
        }}
      >
        <span
          aria-hidden
          className="absolute -top-2.5 left-1/2 h-[18px] w-14 -translate-x-1/2 -rotate-3"
          style={{ background: "color-mix(in srgb, var(--maiz-300) 80%, transparent)" }}
        />
        <div className="font-mono text-[10px] font-bold uppercase tracking-[1.5px] text-chili-600">
          Plato {current + 1} de {dishes.length}
        </div>
        <h3 className="mt-1 font-marker text-[24px] leading-tight text-ink-800">{dish.name}</h3>
        {dish.image ? (
          <figure className="float-right m-0 mb-2 ml-3 mt-3 w-[42%] max-w-[160px] rotate-2 border-2 border-ink-700 bg-white p-1.5 pb-1 shadow-[0_3px_0_0_var(--ink-700)]">
            <div className="relative aspect-square w-full overflow-hidden bg-masa-100">
              <Image src={dish.image.url} alt={dish.image.alt} fill sizes="160px" className="object-cover" />
            </div>
            <figcaption className="pt-1 leading-none">
              <PhotoCredit image={dish.image} tone="light" />
            </figcaption>
          </figure>
        ) : null}
        <p className="mt-3 text-sm leading-[26px] text-ink-500">{dish.description}</p>
        <div className="clear-both mt-3 flex items-center justify-between pt-1">
          <span className="font-marker text-[17px] text-jade-600">¡Buen provecho!</span>
          <span className="flex gap-2">
            <button
              type="button"
              onClick={() => go(-1)}
              aria-label="Plato anterior"
              className="grid h-9 w-9 place-items-center rounded-[12px] border-2 border-ink-700 bg-white font-bold shadow-[0_3px_0_0_var(--ink-700)] active:translate-y-[3px] active:shadow-none"
            >
              ‹
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              aria-label="Plato siguiente"
              className="grid h-9 w-9 place-items-center rounded-[12px] border-2 border-ink-700 bg-white font-bold shadow-[0_3px_0_0_var(--ink-700)] active:translate-y-[3px] active:shadow-none"
            >
              ›
            </button>
          </span>
        </div>
      </article>
    </div>
  )
}
