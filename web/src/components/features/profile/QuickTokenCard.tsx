"use client"

// Personal access tokens for the iOS Shortcut (POST /api/quick).
// A new token is shown exactly once, together with the endpoint URL, so the
// user can paste both into the Shortcut.
import { useEffect, useState, useSyncExternalStore } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  createQuickToken,
  listQuickTokens,
  revokeQuickToken,
  type QuickToken,
} from "@/actions/quick"

const noSubscribe = () => () => {}

export function QuickTokenCard() {
  const [tokens, setTokens] = useState<QuickToken[]>([])
  const [name, setName] = useState("iPhone")
  const [newToken, setNewToken] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  // Full URL on the client, relative during SSR (no window there).
  const endpoint = useSyncExternalStore(
    noSubscribe,
    () => `${window.location.origin}/api/quick`,
    () => "/api/quick",
  )

  useEffect(() => {
    listQuickTokens().then(setTokens)
  }, [])

  const handleCreate = async () => {
    setBusy(true)
    setError(null)
    const res = await createQuickToken(name)
    setBusy(false)
    if (res.error || !res.token) {
      setError(res.error ?? "Algo salió mal.")
      return
    }
    setNewToken(res.token)
    setCopied(false)
    setTokens(await listQuickTokens())
  }

  const handleRevoke = async (id: string) => {
    const res = await revokeQuickToken(id)
    if (res.error) {
      setError(res.error)
      return
    }
    setTokens((t) => t.filter((x) => x.id !== id))
  }

  const handleCopy = async () => {
    if (!newToken) return
    try {
      await navigator.clipboard.writeText(newToken)
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="rounded-[20px] border border-ink-100 bg-white p-6 shadow-sm">
      <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-chili-600">
        iPhone-Kurzbefehl
      </div>
      <div className="mt-1 font-display text-xl font-extrabold text-ink-800">Traductor rápido</div>
      <p className="mt-1 text-sm text-ink-500">
        Crea un token y pégalo en el Kurzbefehl, junto con esta URL:
      </p>
      <code className="mt-2 block break-all rounded-[10px] bg-masa-50 p-2 font-mono text-xs text-ink-700">
        {endpoint}
      </code>

      {newToken && (
        <div className="mt-4 rounded-[14px] border-2 border-maiz-400 bg-maiz-50 p-3">
          <div className="text-sm font-bold text-ink-800">Tu token (solo se muestra una vez):</div>
          <code className="mt-2 block break-all font-mono text-xs text-ink-800">{newToken}</code>
          <Button size="sm" variant="outline" className="mt-3" onClick={handleCopy}>
            {copied ? "¡Copiado!" : "Copiar"}
          </Button>
        </div>
      )}

      <div className="mt-4 flex gap-2">
        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={60}
          aria-label="Nombre del token"
        />
        <Button onClick={handleCreate} disabled={busy}>
          {busy ? "Cocinando…" : "Crear"}
        </Button>
      </div>

      {error && <p className="mt-3 text-sm text-rosa-700">¡Ay, no! {error}</p>}

      {tokens.length > 0 && (
        <ul className="mt-4 divide-y divide-ink-100">
          {tokens.map((t) => (
            <li key={t.id} className="flex items-center justify-between gap-3 py-2">
              <div className="min-w-0">
                <div className="truncate text-sm font-bold text-ink-800">{t.name}</div>
                <div className="font-mono text-[11px] text-ink-400">
                  {t.last_used_at
                    ? `usado ${new Date(t.last_used_at).toLocaleDateString()}`
                    : "sin usar"}
                </div>
              </div>
              <Button size="sm" variant="ghost" onClick={() => handleRevoke(t.id)}>
                Revocar
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
