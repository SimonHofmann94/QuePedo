// Renders one block of a grammar lesson (text, rules, examples, table).
// Shared by the chapter page and the journey step page.
import type { GrammarContentBlock } from "@chingon/shared"

export function GrammarBlock({ block }: { block: GrammarContentBlock }) {
  if (block.type === "text") {
    return <p className="text-[15px] leading-relaxed text-ink-700">{block.content}</p>
  }
  if (block.type === "rules" && block.items) {
    return (
      <div className="rounded-[16px] border-l-4 border-chili-400 bg-chili-50 p-5">
        <div className="mb-2 font-mono text-[11px] font-bold uppercase tracking-wider text-chili-600">
          Reglas clave
        </div>
        <ul className="space-y-2">
          {block.items.map((item, i) => (
            <li key={i} className="flex gap-2 text-[14px] text-ink-700">
              <span className="text-chili-500">•</span>
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>
    )
  }
  if (block.type === "examples" && block.examples) {
    return (
      <div className="rounded-[16px] border border-jade-200 bg-jade-50 p-5">
        <div className="mb-3 font-mono text-[11px] font-bold uppercase tracking-wider text-jade-700">
          Ejemplos
        </div>
        <div className="space-y-3">
          {block.examples.map((ex, i) => (
            <div key={i}>
              <div className="font-display text-base font-bold text-ink-800">{ex.es}</div>
              <div className="mt-0.5 text-sm italic text-ink-500">{ex.en}</div>
            </div>
          ))}
        </div>
      </div>
    )
  }
  if (block.type === "table" && block.headers && block.rows) {
    return (
      <div className="overflow-hidden rounded-[16px] border border-ink-100">
        <table className="w-full">
          <thead className="border-b border-ink-100 bg-masa-50">
            <tr>
              {block.headers.map((h, i) => (
                <th
                  key={i}
                  className="px-4 py-2.5 text-left font-mono text-[11px] font-bold uppercase tracking-wider text-ink-600"
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100">
            {block.rows.map((row, i) => (
              <tr key={i} className="hover:bg-masa-50">
                {row.map((cell, j) => (
                  <td key={j} className="px-4 py-2.5 text-sm text-ink-700">
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )
  }
  return null
}
