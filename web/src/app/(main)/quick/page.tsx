"use client"

// Quick translate: the page the home-screen web app opens on (manifest
// start_url). One field, one answer, save only on an explicit tap.
import Link from "next/link"
import { useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { translateQuick } from "@/actions/quick"
import { addVocabulary } from "@/actions/vocabulary"
import type { QuickWord } from "@/lib/quickTranslate"

type SaveState = "idle" | "saving" | "saved" | "error"

export default function QuickPage() {
  const [text, setText] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [needsLogin, setNeedsLogin] = useState(false)
  const [result, setResult] = useState<{ input: string; word: QuickWord; exists: boolean } | null>(null)
  const [saveState, setSaveState] = useState<SaveState>("idle")
  const inputRef = useRef<HTMLInputElement>(null)

  const handleTranslate = async (e: React.FormEvent) => {
    e.preventDefault()
    const input = text.trim()
    if (!input || loading) return
    setLoading(true)
    setError(null)
    setSaveState("idle")
    const res = await translateQuick(input)
    setLoading(false)
    if (res.error || !res.word) {
      setError(res.error ?? "Algo salió mal.")
      setNeedsLogin(res.needsLogin ?? false)
      setResult(null)
      return
    }
    setResult({ input, word: res.word, exists: res.exists ?? false })
  }

  const handleSave = async () => {
    if (!result) return
    setSaveState("saving")
    const { word } = result
    const res = await addVocabulary(
      {
        term: word.term,
        translations: word.translations,
        context_sentence: word.context_sentence,
        difficulty_rating: word.difficulty_rating,
        tags: word.tags,
        synonyms: word.synonyms,
      },
      "ai_generated",
      `Quick: ${result.input}`,
    )
    setSaveState(res.error ? "error" : "saved")
  }

  const handleNext = () => {
    setText("")
    setResult(null)
    setSaveState("idle")
    inputRef.current?.focus()
  }

  return (
    <div className="p-4 md:p-10">
      <div className="mx-auto max-w-xl space-y-5">
        <div>
          <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-chili-600">
            Traductor rápido
          </div>
          <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight text-ink-800">
            ¿Qué palabra buscas?
          </h1>
          <p className="mt-1 text-sm text-ink-500">Deutsch, English o español. Te damos la versión mexicana.</p>
        </div>

        <form onSubmit={handleTranslate} className="flex gap-2">
          <Input
            ref={inputRef}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="z. B. Bus, Schwimmbad, ¿qué onda?"
            maxLength={200}
            autoFocus
            autoCapitalize="off"
            autoCorrect="off"
            enterKeyHint="go"
          />
          <Button type="submit" disabled={loading || !text.trim()}>
            {loading ? "Cocinando…" : "¡Dale!"}
          </Button>
        </form>

        {error && (
          <div className="rounded-[14px] border-2 border-rosa-300 bg-rosa-50 p-4 text-sm text-rosa-700">
            <strong>¡Ay, no!</strong> {error}
            {needsLogin && (
              <Link href="/login" className="ml-2 font-bold text-chili-600 underline underline-offset-4">
                Iniciar sesión
              </Link>
            )}
          </div>
        )}

        {result && (
          <div className="rounded-[20px] border-[3px] border-chili-500 bg-white p-5 shadow-[0_4px_0_0_var(--chili-500)]">
            <div className="flex flex-wrap items-center gap-2">
              <div className="font-display text-3xl font-extrabold text-ink-800">{result.word.term}</div>
              {result.exists && <Badge color="jade" variant="soft" size="sm">Ya la tienes</Badge>}
            </div>
            <dl className="mt-4 space-y-2 text-[15px]">
              <div className="flex gap-2">
                <dt className="w-8 shrink-0 font-mono text-xs font-bold uppercase leading-6 text-ink-400">de</dt>
                <dd className="text-ink-800">{result.word.translations.de.join(" · ")}</dd>
              </div>
              <div className="flex gap-2">
                <dt className="w-8 shrink-0 font-mono text-xs font-bold uppercase leading-6 text-ink-400">en</dt>
                <dd className="text-ink-800">{result.word.translations.en.join(" · ")}</dd>
              </div>
              <div className="flex gap-2">
                <dt className="w-8 shrink-0 font-mono text-xs font-bold uppercase leading-6 text-ink-400">es</dt>
                <dd className="text-ink-600">{result.word.translations.es.join(" · ")}</dd>
              </div>
            </dl>
            {result.word.context_sentence && (
              <p className="mt-4 rounded-[10px] bg-masa-50 p-3 italic text-ink-700">
                „{result.word.context_sentence}“
              </p>
            )}
            {result.word.note && <p className="mt-3 text-sm text-ink-500">{result.word.note}</p>}

            <div className="mt-5 flex flex-wrap gap-3">
              {!result.exists && saveState !== "saved" && (
                <Button variant="success" onClick={handleSave} disabled={saveState === "saving"}>
                  {saveState === "saving" ? "Cocinando…" : "Guardar"}
                </Button>
              )}
              {saveState === "saved" && (
                <Badge color="jade" variant="solid">¡Órale! Guardada</Badge>
              )}
              <Button variant="ghost" onClick={handleNext}>Otra palabra</Button>
            </div>
            {saveState === "error" && (
              <p className="mt-3 text-sm text-rosa-700">¡Ay, no! No se pudo guardar.</p>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
