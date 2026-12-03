// The grammar journey map: a painted board (landscape.ts) with the path, its
// step nodes, the chapter tests and a sticker per sight on top.
//
// Server-rendered SVG. Nodes the learner may open are plain links; locked
// ones are inert (admins get links everywhere). The current node carries
// id="journey-current" so <ScrollToCurrent> can bring it into view.
import type { JourneyNode, JourneyProgress, JourneyRegion } from "@chingon/shared"
import { MAP_W, bez, landscapeSvg, mapHeight, segPath, segments, stopPoint } from "./landscape"

const v = (t: string) => `var(--${t})`
const INK = v("ink-700")

export interface JourneyMapProps {
  region: JourneyRegion
  progress: JourneyProgress
  /** Chapter titles in the reader's locale, by chapter id. */
  chapterTitles: Record<number, string>
  isAdmin: boolean
}

const shorten = (s: string, max: number) => (s.length > max ? `${s.slice(0, max - 1).trimEnd()}…` : s)
const sightLabel = (sight: string) => sight.split(",")[0]

export function JourneyMap({ region, progress, chapterTitles, isAdmin }: JourneyMapProps) {
  const n = region.stops.length
  const total = mapHeight(n)
  const segs = segments(n)
  const byKey = new Map(progress.nodes.map((node) => [node.key, node]))
  const href = (node: JourneyNode) => `/grammar/${region.level}/${node.chapterId}/${node.step}`
  const open = (node: JourneyNode) => isAdmin || node.state !== "locked"

  // Where the orange "travelled" part of the road ends.
  const currentStop = progress.current
    ? region.stops.findIndex((s) => s.chapterId === progress.current!.chapterId)
    : n
  let travelled = segs.slice(0, currentStop).map(([a, b]) => segPath(a, b)).join(" ")
  if (progress.current && currentStop < n) {
    const stop = region.stops[currentStop]
    const m = stop.steps.length + 1
    const k = progress.current.step === "test" ? m - 1 : progress.current.step
    const t = (k + 1) / (m + 1)
    const [a, b] = segs[currentStop]
    const pts = Array.from({ length: 24 }, (_, i) => bez(a, b, (i / 23) * t))
    travelled += ` M${pts.map((p) => p.map((c) => c.toFixed(1)).join(",")).join(" L")}`
  }
  const road = segs.map(([a, b]) => segPath(a, b)).join(" ")
  const lastStop = stopPoint(n - 1)
  const roadOut = `M${lastStop[0]},${lastStop[1]} C${lastStop[0]},${total - 20} ${MAP_W / 2},${total - 40} ${MAP_W / 2},${total}`

  return (
    <svg
      viewBox={`0 0 ${MAP_W} ${total}`}
      className="block h-auto w-full"
      role="img"
      aria-label={`Mapa de ${region.name}`}
    >
      <defs>
        <filter id="journey-gray">
          <feColorMatrix type="saturate" values="0" />
        </filter>
      </defs>
      <g dangerouslySetInnerHTML={{ __html: landscapeSvg(region.stops.map((s) => s.biome)) }} />

      {/* Road */}
      <path d={`${road} ${roadOut}`} fill="none" stroke={INK} strokeWidth={20} strokeLinecap="round" />
      <path d={`${road} ${roadOut}`} fill="none" stroke={v("masa-50")} strokeWidth={15} strokeLinecap="round" />
      <path d={travelled} fill="none" stroke={v("chili-400")} strokeWidth={15} strokeLinecap="round" />
      <path d={`${road} ${roadOut}`} fill="none" stroke={INK} strokeWidth={1.6} strokeDasharray="6 9" opacity={0.35} />

      {/* Stops: sticker, stamp or lock, name ribbon */}
      {region.stops.map((stop, i) => {
        const [x, y] = stopPoint(i)
        const test = byKey.get(`${stop.chapterId}:test`)!
        const passed = test.state === "done"
        const reached = passed || progress.current?.chapterId === stop.chapterId
        const ribbon = passed ? v("jade-500") : reached ? v("chili-500") : v("masa-500")
        const name = sightLabel(stop.sight)
        const half = name.length * 4.6 + 26
        const sub = `CAP. ${stop.chapterId + 1} · ${shorten(chapterTitles[stop.chapterId] ?? "", 34).toUpperCase()}`
        const subHalf = sub.length * 3.1 + 14
        return (
          <g key={stop.chapterId}>
            <ellipse cx={x} cy={y + 40} rx={50} ry={9} fill={INK} opacity={0.18} />
            <image
              href={`/journey/stickers/${region.country}/${stop.sticker}.webp`}
              x={x - 66}
              y={y - 84}
              width={132}
              height={132}
              preserveAspectRatio="xMidYMax meet"
              filter={reached ? undefined : "url(#journey-gray)"}
              opacity={reached ? 1 : 0.75}
            />
            {!passed && reached && (
              <ellipse cx={x} cy={y + 40} rx={58} ry={12} fill="none" stroke={v("chili-500")} strokeWidth={3} strokeDasharray="6 5" />
            )}
            {passed && (
              <g transform={`translate(${x + 50} ${y - 70}) rotate(14)`}>
                <rect x={-24} y={-10} width={48} height={20} rx={5} fill="white" stroke={v("jade-600")} strokeWidth={2.2} />
                <text y={5} textAnchor="middle" className="font-mono" fontWeight={800} fontSize={10} fill={v("jade-600")}>
                  ✓ {region.level.toUpperCase()}·{stop.chapterId + 1}
                </text>
              </g>
            )}
            {!reached && (
              <g transform={`translate(${x + 52} ${y - 66})`}>
                <circle r={12} fill={v("ink-500")} stroke={INK} strokeWidth={2} />
                <text y={4.5} textAnchor="middle" fontSize={11}>🔒</text>
              </g>
            )}
            <g transform={`translate(${x} ${y + 54})`}>
              <path
                d={`M${-half} -12 H${half} L${half - 8} 2 L${half} 16 H${-half} L${-half + 8} 2 Z`}
                fill={ribbon}
                stroke={INK}
                strokeWidth={2}
                strokeLinejoin="round"
              />
              <text y={7} textAnchor="middle" className="font-marker" fontSize={15} fill="white">{name}</text>
              <rect x={-subHalf} y={21} width={subHalf * 2} height={16} rx={8} fill="white" opacity={0.85} />
              <text y={32.5} textAnchor="middle" className="font-mono" fontWeight={700} fontSize={10} fill={INK} opacity={0.75}>
                {sub}
              </text>
            </g>
          </g>
        )
      })}

      {/* Step nodes and chapter tests */}
      {region.stops.map((stop, i) => {
        const [a, b] = segs[i]
        const steps = [...stop.steps.map((_, k) => k), "test" as const]
        return steps.map((step, k) => {
          const node = byKey.get(`${stop.chapterId}:${step}`)!
          const [x, y] = bez(a, b, (k + 1) / (steps.length + 1))
          const isTest = step === "test"
          const R = isTest ? 19 : 15
          const fill =
            node.state === "done" ? v("jade-500")
              : node.state === "current" ? v("chili-500")
                : isTest ? v("maiz-200") : "white"
          const label = isTest ? "🏁" : node.state === "done" ? "✓" : String(k + 1)
          const what = isTest ? `Examen del capítulo ${stop.chapterId + 1}` : `Capítulo ${stop.chapterId + 1}, etapa ${k + 1}`
          const body = (
            <g id={node.state === "current" ? "journey-current" : undefined}>
              {node.state === "current" && <circle cx={x} cy={y} r={R + 9} fill={v("chili-200")} opacity={0.8} />}
              <circle cx={x} cy={y + 3.5} r={R} fill={INK} />
              <circle cx={x} cy={y} r={R} fill={fill} stroke={INK} strokeWidth={2} />
              <text
                x={x}
                y={y + (isTest ? 5 : 4.5)}
                textAnchor="middle"
                className="font-mono"
                fontWeight={800}
                fontSize={isTest ? 15 : 13}
                fill={node.state === "locked" ? v("ink-300") : "white"}
              >
                {label}
              </text>
              {node.state === "current" && (
                <g transform={`translate(${x} ${y - 46})`}>
                  <path d="M0 22 L-7 12 H7 Z" fill={INK} />
                  <rect x={-46} y={-6} width={92} height={20} rx={10} fill={INK} />
                  <text y={8.5} textAnchor="middle" fontWeight={800} fontSize={11} fill="white">¡Aquí vas!</text>
                </g>
              )}
            </g>
          )
          return open(node) ? (
            <a key={node.key} href={href(node)} aria-label={what}>{body}</a>
          ) : (
            <g key={node.key} aria-label={`${what} (bloqueada)`}>{body}</g>
          )
        })
      })}
    </svg>
  )
}
