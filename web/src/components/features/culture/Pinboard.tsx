import type { CSSProperties, ReactNode } from "react"

/** Hand-pinned look: each polaroid hangs a little crooked, never twice the same in a row. */
export const TILTS = [-3, 2, -1.5, 2.5, -2, 1, 3, -2.5, 1.5, -1]
const PIN_FAMILIES = ["chili", "cielo", "jade", "maiz", "rosa", "jacaranda"] as const

/** A cork board: masa base speckled with darker and lighter grains, wooden frame. */
export function Corkboard({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={`rounded-[24px] border-[6px] border-masa-600 p-4 shadow-[inset_0_2px_8px_rgba(26,25,21,0.35),0_5px_0_0_var(--ink-700)] sm:p-6 ${className}`}
      style={{
        backgroundColor: "var(--masa-400)",
        backgroundImage:
          "radial-gradient(color-mix(in srgb, var(--masa-600) 55%, transparent) 1px, transparent 1.4px), radial-gradient(color-mix(in srgb, var(--masa-50) 45%, transparent) 1px, transparent 1.4px)",
        backgroundSize: "9px 9px, 13px 13px",
        backgroundPosition: "0 0, 4px 6px",
      }}
    >
      {children}
    </div>
  )
}

/**
 * A polaroid held by a push pin. `index` picks its tilt (and pin colour unless
 * `pin` names a colour family). Put it inside a `group` element to get the
 * straighten-and-lift on hover.
 */
export function Polaroid({
  index,
  pin,
  tilt = 1,
  children,
  className = "",
}: {
  index: number
  pin?: string
  /** Scales the tilt — text-heavy polaroids read better a bit straighter. */
  tilt?: number
  children: ReactNode
  className?: string
}) {
  const family = pin ?? PIN_FAMILIES[index % PIN_FAMILIES.length]
  const style: CSSProperties = { rotate: `${TILTS[index % TILTS.length] * tilt}deg` }
  return (
    <div
      className={`relative bg-white p-2 pb-0 shadow-[0_8px_14px_-4px_rgba(26,25,21,0.45)] transition-transform duration-200 group-hover:z-10 group-hover:scale-[1.03] group-hover:!rotate-0 sm:p-2.5 sm:pb-0 ${className}`}
      style={style}
    >
      <span
        aria-hidden
        className="absolute -top-2.5 left-1/2 z-10 h-5 w-5 -translate-x-1/2 rounded-full border-2 border-ink-700 shadow-[0_3px_0_0_var(--ink-700)]"
        style={{ background: `radial-gradient(circle at 35% 35%, white 0 2px, var(--${family}-400) 3px)` }}
      />
      {children}
    </div>
  )
}
