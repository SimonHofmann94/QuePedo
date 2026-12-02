"use client"

import { useState, type ReactNode } from "react"
import Link from "next/link"
import { X } from "lucide-react"
import Image from "next/image"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import type { FlatImage } from "@/components/features/culture/CultureImage"
import { FAMILY } from "@/components/features/culture/map/families"

/** One country, fully localized on the server. */
export interface CultureCard {
  id: string
  flag: string
  name: string
  nameEs: string
  capital: string
  population: string
  /** v2 countries only — the card becomes photo-led when this is present. */
  hero: FlatImage | null
  tagline: string | null
  /** First slang entry. Only shown on countries without a photo yet. */
  teaser: { term: string; meaning: string } | null
}

/** Hand-pinned look: each polaroid hangs a little crooked, never twice the same in a row. */
const TILTS = [-3, 2, -1.5, 2.5, -2, 1, 3, -2.5, 1.5, -1]

/**
 * Wikimedia thumbnails are addressable by width, and 250/500 are on the
 * allowlist — so a card can ask for a small file instead of making the image
 * optimizer pull the 1920px hero for a thumbnail.
 */
function atWidth(url: string, w: 250 | 500): string {
  return url.replace(/\/\d+px-/, `/${w}px-`)
}

/**
 * `map` is the server-rendered <IllustratedMap>. Taps are handled here by
 * delegation on the `data-country` attribute, so the map's ~50 KB of shape
 * data stays in the HTML and never ships as JavaScript.
 */
export function CultureExplorer({ countries, map }: { countries: CultureCard[]; map: ReactNode }) {
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const selected = selectedId
    ? countries.find((c) => c.id === selectedId) ?? null
    : null

  return (
    <>
      <div className="md:grid md:grid-cols-[minmax(0,560px)_300px] md:items-start md:gap-6">
        <div
          className="overflow-hidden rounded-[24px] border-2 border-ink-700 bg-cielo-100 shadow-[0_5px_0_0_var(--ink-700)]"
          onClick={(e) => {
            const hit = (e.target as Element).closest("[data-country]")
            const id = hit?.getAttribute("data-country")
            if (id) setSelectedId(id)
          }}
          onKeyDown={(e) => {
            if (e.key !== "Enter" && e.key !== " ") return
            const id = (e.target as Element).getAttribute("data-country")
            if (id) {
              e.preventDefault()
              setSelectedId(id)
            }
          }}
        >
          {selectedId ? (
            <style>{`
              .cmap [data-country="${selectedId}"] .shape { fill: var(--c-on); }
              .cmap [data-country="${selectedId}"] .cmap-pin-face { fill: var(--c-fill); }
              .cmap [data-country="${selectedId}"] .cmap-tag { display: inline; }
            `}</style>
          ) : null}
          {map}
        </div>

        {/* Preview card — below the map on mobile, beside it on md+ */}
        <div className="mt-4 rounded-[16px] border border-ink-100 bg-white p-4 shadow-lg md:sticky md:top-6 md:mt-0">
          {selected ? (
            <div className="relative pr-5">
              <button
                type="button"
                aria-label="Cerrar"
                onClick={() => setSelectedId(null)}
                className="absolute -right-2 -top-1 rounded-full p-1 text-ink-400 transition-colors hover:bg-ink-100 hover:text-ink-700"
              >
                <X className="h-4 w-4" />
              </button>
              {selected.hero ? (
                <div className="relative mb-2.5 aspect-[3/2] w-full overflow-hidden rounded-[10px] bg-masa-100">
                  <Image
                    src={atWidth(selected.hero.url, 250)}
                    alt={selected.hero.alt}
                    fill
                    sizes="280px"
                    className="object-cover"
                  />
                </div>
              ) : null}
              <div className="font-display text-xl font-bold leading-tight text-ink-800">
                {selected.flag} {selected.name}
              </div>
              <div className="font-display text-sm italic text-ink-400">
                {selected.nameEs}
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <Badge color="cielo" variant="soft" size="sm">
                  🏛 {selected.capital}
                </Badge>
                <Badge color="jade" variant="soft" size="sm">
                  👥 {selected.population}
                </Badge>
              </div>
              {selected.tagline ? (
                <div className="mt-2 line-clamp-3 text-xs text-ink-500">{selected.tagline}</div>
              ) : selected.teaser ? (
                <div className="mt-2 text-xs text-ink-500">
                  «{selected.teaser.term}» — {selected.teaser.meaning}
                </div>
              ) : null}
              <Link href={`/culture/${selected.id}`} className="mt-3 block">
                <Button variant="primary" size="sm">Explorar →</Button>
              </Link>
            </div>
          ) : (
            <>
              <div className="font-display text-xl font-bold leading-tight text-ink-800">
                Toca un país 👆
              </div>
              <div className="mt-1 text-xs text-ink-500">
                Toca una bandera o un país del mapa para ver su slang, vocabulario y lugares.
              </div>
            </>
          )}
        </div>
      </div>

      {/* Pinnwand: every country as a polaroid pinned to a cork board */}
      <div
        className="mt-8 rounded-[24px] border-[6px] border-masa-600 p-4 shadow-[inset_0_2px_8px_rgba(26,25,21,0.35),0_5px_0_0_var(--ink-700)] sm:p-6"
        style={{
          // cork: masa base speckled with darker and lighter grains
          backgroundColor: "var(--masa-400)",
          backgroundImage:
            "radial-gradient(color-mix(in srgb, var(--masa-600) 55%, transparent) 1px, transparent 1.4px), radial-gradient(color-mix(in srgb, var(--masa-50) 45%, transparent) 1px, transparent 1.4px)",
          backgroundSize: "9px 9px, 13px 13px",
          backgroundPosition: "0 0, 4px 6px",
        }}
      >
        <div className="grid grid-cols-2 gap-x-4 gap-y-7 pt-2 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-4">
          {countries.map((c, i) => {
            const fam = FAMILY[c.id] ?? "chili"
            const tilt = TILTS[i % TILTS.length]
            return (
              <Link key={c.id} href={`/culture/${c.id}`} className="reveal group block">
                <div
                  className="relative bg-white p-2 pb-0 shadow-[0_8px_14px_-4px_rgba(26,25,21,0.45)] transition-transform duration-200 group-hover:z-10 group-hover:scale-[1.04] group-hover:!rotate-0 group-active:scale-[0.98] sm:p-2.5 sm:pb-0"
                  style={{ rotate: `${tilt}deg` }}
                >
                  {/* push pin */}
                  <span
                    aria-hidden
                    className="absolute -top-2.5 left-1/2 z-10 h-5 w-5 -translate-x-1/2 rounded-full border-2 border-ink-700 shadow-[0_3px_0_0_var(--ink-700)]"
                    style={{
                      background: `radial-gradient(circle at 35% 35%, white 0 2px, var(--${fam}-400) 3px)`,
                    }}
                  />
                  <div className="relative aspect-square w-full overflow-hidden bg-masa-100">
                    {c.hero ? (
                      <Image
                        src={atWidth(c.hero.url, 500)}
                        alt={c.hero.alt}
                        fill
                        sizes="(min-width: 1024px) 22vw, (min-width: 640px) 30vw, 45vw"
                        className="object-cover"
                      />
                    ) : (
                      <div
                        className="flex h-full flex-col items-center justify-center gap-1.5 p-3 text-center"
                        style={{ backgroundColor: `var(--${fam}-100)` }}
                      >
                        <span className="text-[44px] leading-none">{c.flag}</span>
                        {c.teaser ? (
                          <span className="font-display text-sm font-bold leading-tight text-ink-700">
                            «{c.teaser.term}»
                          </span>
                        ) : null}
                      </div>
                    )}
                  </div>
                  <div className="px-0.5 pb-3 pt-2.5">
                    <div className="flex items-start gap-1.5">
                      <span className="text-sm leading-[1.3] sm:text-base">{c.flag}</span>
                      <span className="min-w-0 break-words [hyphens:auto] font-marker text-[15px] leading-tight text-ink-800 sm:text-[17px]">{c.name}</span>
                    </div>
                    {c.tagline ? (
                      <div className="mt-1 line-clamp-2 text-[11px] leading-snug text-ink-500 sm:text-xs">{c.tagline}</div>
                    ) : c.teaser ? (
                      <div className="mt-1 line-clamp-2 text-[11px] leading-snug text-ink-500 sm:text-xs">{c.teaser.meaning}</div>
                    ) : null}
                  </div>
                </div>
              </Link>
            )
          })}
        </div>
      </div>
    </>
  )
}
