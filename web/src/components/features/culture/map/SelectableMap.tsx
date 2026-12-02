"use client"

import { useState, type ReactNode } from "react"

/**
 * Makes a server-rendered country map tappable: tapping a sight pin shows its
 * name tag, tapping it again (or anywhere else) hides it. The map's SVG stays
 * server HTML; this only adds one listener and one style rule.
 */
export function SelectableMap({ children, className }: { children: ReactNode; className?: string }) {
  const [pin, setPin] = useState<string | null>(null)

  const pick = (target: EventTarget) => {
    const id = (target as Element).closest("[data-pin]")?.getAttribute("data-pin") ?? null
    setPin((cur) => (id === cur ? null : id))
  }

  return (
    <div
      className={className}
      onClick={(e) => pick(e.target)}
      onKeyDown={(e) => {
        if (e.key !== "Enter" && e.key !== " ") return
        if (!(e.target as Element).closest("[data-pin]")) return
        e.preventDefault()
        pick(e.target)
      }}
    >
      {pin !== null ? (
        <style>{`
          .smap [data-pin="${pin}"] .smap-face { fill: var(--maiz-200); }
          .smap .smap-tag[data-tag="${pin}"] { display: inline; }
        `}</style>
      ) : null}
      {children}
    </div>
  )
}
