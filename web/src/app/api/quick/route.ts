// iPhone quick-translate endpoint, called by the iOS Shortcut.
//
// An API route rather than a server action because the caller is not the web
// app: Shortcuts speaks plain HTTP + JSON. Auth is a personal access token
// (migration 029) sent as `Authorization: Bearer <token>`.
//
//   POST { "text": "Bus" }            → translate. Returns the word, whether it
//                                        is already saved, and a display string.
//   POST { "save": <word>, "text": … } → save a word the user confirmed. <word>
//                                        is the object the translate call returned.
//   POST { "text": "Bus", "add": true } → translate AND save in one go (the
//                                        "add to my vocabulary" Shortcut).
//
// Plain translate never saves; saving needs either `save` or `add`.
import { createHash } from "node:crypto"
import { NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"
import { ClaudeError } from "@chingon/shared/ai/claude"
import {
    formatQuickDisplay,
    normalizeQuickInput,
    quickTranslate,
    quickWordSchema,
} from "@/lib/quickTranslate"

export const runtime = "nodejs"

function anonClient() {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    if (!url || !key) throw new Error("Supabase env not configured")
    return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
}

function fail(status: number, error: string) {
    return NextResponse.json({ error, display: error }, { status })
}

function tokenHash(req: Request): string | null {
    const header = req.headers.get("authorization") ?? ""
    const token = header.match(/^Bearer\s+(\S+)$/i)?.[1]
    if (!token || token.length < 32 || token.length > 128) return null
    return createHash("sha256").update(token).digest("hex")
}

// The Shortcuts editor makes it easy to build the save call in slightly
// different shapes. Accept all the ones it produces:
//   { "text": …, "save": {word} }                    (intended)
//   { "Text": …, "Save": … }                         (capitalised keys)
//   { "save": "{…json…}" }                           (dictionary put in a Text field)
//   { "save": { "save": {word}, "text": … } }        (both fields nested in one dictionary)
function normalizeBody(raw: unknown): Record<string, unknown> {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new Error("not an object")
    const lower = (o: object) =>
        Object.fromEntries(Object.entries(o).map(([k, v]) => [k.toLowerCase(), v]))
    const body = lower(raw)
    if (typeof body.save === "string") {
        body.save = JSON.parse(body.save)
    }
    if (body.save && typeof body.save === "object" && !Array.isArray(body.save)) {
        const inner = lower(body.save)
        if (inner.save !== undefined) {
            body.text ??= inner.text
            body.save = typeof inner.save === "string" ? JSON.parse(inner.save) : inner.save
        }
    }
    return body
}

export async function POST(req: Request) {
    const hash = tokenHash(req)
    if (!hash) return fail(401, "¡Ay, no! Falta el token. Revisa tu Kurzbefehl.")

    let body: Record<string, unknown>
    try {
        body = normalizeBody(await req.json())
    } catch {
        return fail(400, "¡Ay, no! Petición inválida.")
    }

    const supabase = anonClient()

    // ---- save -------------------------------------------------------------
    if (body.save !== undefined) {
        const parsed = quickWordSchema.safeParse(body.save)
        if (!parsed.success) return fail(400, "¡Ay, no! Palabra inválida.")
        const w = parsed.data
        const { data, error } = await supabase.rpc("quick_add_vocabulary", {
            p_token_hash: hash,
            p_term: w.term,
            p_translations: w.translations,
            p_context_sentence: w.context_sentence ?? null,
            p_difficulty_rating: w.difficulty_rating,
            p_tags: w.tags,
            p_synonyms: w.synonyms,
            p_input: normalizeQuickInput(body.text) ?? "",
        })
        if (error) {
            console.error("[quick] save failed:", error.message)
            return fail(500, "¡Ay, no! No se pudo guardar.")
        }
        if (data === "unauthorized") return fail(401, "¡Ay, no! Token inválido o revocado.")
        const display = data === "exists"
            ? `„${w.term}“ ist schon in deinen Vokabeln.`
            : `¡Órale! „${w.term}“ gespeichert.`
        return NextResponse.json({ status: data, display })
    }

    // ---- translate --------------------------------------------------------
    const input = normalizeQuickInput(body.text)
    if (!input) return fail(400, "¡Ay, no! Escribe una palabra (máx. 200 caracteres).")

    const { data: userId, error: authError } = await supabase.rpc("quick_use_token", { p_token_hash: hash })
    if (authError) {
        if (authError.message.includes("quick_rate_limited")) {
            return fail(429, "¡Ay, no! Tageslimit erreicht. Morgen geht's weiter.")
        }
        console.error("[quick] token check failed:", authError.message)
        return fail(500, "¡Ay, no! Algo salió mal.")
    }
    if (!userId) return fail(401, "¡Ay, no! Token inválido o revocado.")

    let word
    try {
        word = await quickTranslate(input)
    } catch (err) {
        console.error("[quick] translate failed:", err)
        if (err instanceof ClaudeError && err.code === "KEY_MISSING") {
            return fail(503, "¡Ay, no! La IA no está configurada.")
        }
        return fail(502, "¡Ay, no! La IA no respondió. Intenta otra vez.")
    }

    // ---- add: translate + save in one call ---------------------------------
    if (body.add === true || body.add === "true") {
        const { data: status, error } = await supabase.rpc("quick_add_vocabulary", {
            p_token_hash: hash,
            p_term: word.term,
            p_translations: word.translations,
            p_context_sentence: word.context_sentence ?? null,
            p_difficulty_rating: word.difficulty_rating,
            p_tags: word.tags,
            p_synonyms: word.synonyms,
            p_input: input,
        })
        if (error) {
            console.error("[quick] add failed:", error.message)
            return fail(500, "¡Ay, no! No se pudo guardar.")
        }
        if (status === "unauthorized") return fail(401, "¡Ay, no! Token inválido o revocado.")
        const head = status === "exists"
            ? `„${word.term}“ ist schon in deinen Vokabeln.`
            : `¡Órale! „${word.term}“ gespeichert.`
        return NextResponse.json({
            ...word,
            status,
            exists: status === "exists",
            display: `${head}\n🇩🇪 ${word.translations.de.join(" · ")}`,
        })
    }

    const { data: exists } = await supabase.rpc("quick_term_exists", { p_token_hash: hash, p_term: word.term })

    return NextResponse.json({
        ...word,
        exists: exists === true,
        display: formatQuickDisplay(word, exists === true),
    })
}
