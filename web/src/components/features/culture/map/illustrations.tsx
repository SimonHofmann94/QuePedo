// Little hand-drawn map illustrations. Each one is drawn around its own
// origin (bottom-centre) in ~40 map units, ink outline + mercado fills, so it
// matches the chunky look of the rest of the app.

const v = (token: string) => `var(--${token})`
const INK = v("ink-700")
const line = { stroke: INK, strokeWidth: 1.6, strokeLinejoin: "round" as const, strokeLinecap: "round" as const }

type At = { x: number; y: number }

export function Cactus({ x, y }: At) {
  return (
    <g transform={`translate(${x} ${y})`} {...line}>
      <ellipse cx={0} cy={0} rx={13} ry={2.5} fill={v("masa-300")} strokeWidth={1.2} />
      <path d="M-4 0 V-28 a4 4 0 0 1 8 0 V0 Z" fill={v("jade-400")} />
      <path d="M-4 -12 H-9 a3 3 0 0 1 -3 -3 V-21 a2.5 2.5 0 0 1 5 0 V-17 H-4" fill={v("jade-400")} />
      <path d="M4 -16 H9 a3 3 0 0 0 3 -3 V-24 a2.5 2.5 0 0 0 -5 0 V-21 H4" fill={v("jade-400")} />
      <path d="M0 -26 V-4" strokeWidth={1} stroke={v("jade-600")} />
      <circle cx={0} cy={-33} r={2.6} fill={v("rosa-400")} strokeWidth={1.2} />
    </g>
  )
}

export function Pyramid({ x, y }: At) {
  return (
    <g transform={`translate(${x} ${y})`} {...line}>
      <path d="M-20 0 L-15 -6 L-11 -6 L-7 -12 L-3.5 -12 L-3.5 -18 L3.5 -18 L3.5 -12 L7 -12 L11 -6 L15 -6 L20 0 Z" fill={v("maiz-200")} />
      <path d="M-3.5 -18 V-24 H3.5 V-18" fill={v("chili-400")} />
      <path d="M-2.5 0 V-12 M2.5 0 V-12" strokeWidth={1} />
      <path d="M-15 -6 H15 M-7 -12 H7" strokeWidth={1} />
    </g>
  )
}

export function Palm({ x, y }: At) {
  return (
    <g transform={`translate(${x} ${y})`} {...line}>
      <path d="M-1 0 C 0 -10 3 -20 1 -30 L4 -30 C 6 -20 3 -10 3 0 Z" fill={v("maiz-500")} />
      <path d="M2.5 -30 C -6 -38 -14 -34 -17 -28 C -10 -31 -4 -30 2.5 -30 Z" fill={v("jade-400")} />
      <path d="M2.5 -30 C 10 -39 18 -35 20 -28 C 13 -32 8 -31 2.5 -30 Z" fill={v("jade-400")} />
      <path d="M2.5 -30 C -2 -40 4 -45 10 -43 C 5 -40 3 -35 2.5 -30 Z" fill={v("jade-500")} />
      <circle cx={1} cy={-28} r={2} fill={v("masa-600")} strokeWidth={1} />
      <circle cx={4.5} cy={-27.5} r={2} fill={v("masa-600")} strokeWidth={1} />
    </g>
  )
}

export function CoffeeCup({ x, y }: At) {
  return (
    <g transform={`translate(${x} ${y})`} {...line}>
      <ellipse cx={0} cy={0} rx={13} ry={3} fill="white" />
      <path d="M-9 -15 H9 V-6 a5 5 0 0 1 -5 5 H-4 a5 5 0 0 1 -5 -5 Z" fill={v("rosa-200")} />
      <path d="M9 -12 a4 4 0 0 1 0 8" fill="none" />
      <ellipse cx={0} cy={-15} rx={9} ry={2} fill={v("masa-600")} strokeWidth={1.2} />
      <path d="M-3 -20 q-3 -4 0 -7 M3 -20 q-3 -4 0 -7" fill="none" stroke={v("ink-400")} strokeWidth={1.3} />
    </g>
  )
}

export function Volcano({ x, y }: At) {
  return (
    <g transform={`translate(${x} ${y})`} {...line}>
      <path d="M-18 0 L-5 -20 H5 L18 0 Z" fill={v("masa-500")} />
      <path d="M-5 -20 L-2 -16 L1 -19 L5 -20" fill="white" strokeWidth={1.1} />
      <path d="M-3 -24 q-4 -5 1 -8 q5 -3 3 -8" fill="none" stroke={v("ink-300")} strokeWidth={1.6} />
    </g>
  )
}

export function Sun({ x, y }: At) {
  const rays = Array.from({ length: 12 }, (_, i) => i * 30)
  return (
    <g transform={`translate(${x} ${y - 16})`} {...line}>
      {rays.map((a) => (
        <path key={a} d="M0 -11 L3 -17 L-3 -17 Z" fill={v("maiz-300")} strokeWidth={1.1} transform={`rotate(${a})`} />
      ))}
      <circle r={10} fill={v("maiz-300")} />
      <circle cx={-3.5} cy={-2} r={1.1} fill={INK} stroke="none" />
      <circle cx={3.5} cy={-2} r={1.1} fill={INK} stroke="none" />
      <path d="M-4 3 q4 3.5 8 0" fill="none" strokeWidth={1.3} />
    </g>
  )
}

export function Mountains({ x, y, small }: At & { small?: boolean }) {
  const s = small ? 0.75 : 1
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} {...line}>
      <path d="M-22 0 L-9 -22 L0 -8 L8 -26 L22 0 Z" fill={v("masa-400")} />
      <path d="M-13 -15 L-9 -22 L-5 -15 L-7 -13 L-9 -15.5 L-11 -13 Z" fill="white" strokeWidth={1.1} />
      <path d="M3 -16 L8 -26 L13 -16 L10 -14 L8 -17 L6 -14 Z" fill="white" strokeWidth={1.1} />
    </g>
  )
}

export function Whale({ x, y }: At) {
  return (
    <g transform={`translate(${x} ${y})`} {...line}>
      <path d="M-22 -8 C -22 -20 2 -22 10 -12 C 13 -8 16 -10 19 -15 L23 -18 L21 -11 L26 -8 L19 -7 C 14 -2 6 2 -6 1 C -16 0 -22 -3 -22 -8 Z" fill={v("cielo-400")} />
      <path d="M-20 -6 C -12 -2 0 -2 8 -5" fill="none" strokeWidth={1.1} />
      <circle cx={-14} cy={-11} r={1.3} fill={INK} stroke="none" />
      <path d="M-10 -20 q-2 -6 -6 -7 M-10 -20 q1 -6 5 -8" fill="none" stroke={v("cielo-500")} strokeWidth={1.4} />
    </g>
  )
}

export function Compass({ x, y }: At) {
  return (
    <g transform={`translate(${x} ${y})`} {...line}>
      <circle r={24} fill="white" />
      <circle r={19} fill="none" strokeWidth={1} strokeDasharray="2 3" />
      <path d="M0 -21 L5 -5 L0 0 L-5 -5 Z" fill={v("chili-500")} />
      <path d="M0 21 L5 5 L0 0 L-5 5 Z" fill={v("ink-200")} />
      <path d="M-21 0 L-5 -5 L0 0 L-5 5 Z" fill={v("ink-200")} />
      <path d="M21 0 L5 -5 L0 0 L5 5 Z" fill={v("ink-200")} />
      <text y={-28} textAnchor="middle" fontSize={11} fontWeight={700} className="font-mono" fill={INK} stroke="none">N</text>
    </g>
  )
}
