"use server"

import { createHash, randomBytes } from "node:crypto"
import { createClient } from "@/utils/supabase/server"
import { normalizeQuickInput, quickTranslate, type QuickWord } from "@/lib/quickTranslate"

// Quick translate for signed-in users (the /quick page) and management of the
// personal access tokens the iOS Shortcut uses (migration 029).

export type QuickToken = { id: string; name: string; created_at: string; last_used_at: string | null }

export async function translateQuick(
    text: string,
): Promise<{ word?: QuickWord; exists?: boolean; error?: string; needsLogin?: boolean }> {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { error: "Inicia sesión primero.", needsLogin: true }

    const input = normalizeQuickInput(text)
    if (!input) return { error: "Escribe una palabra (máx. 200 caracteres)." }

    try {
        const word = await quickTranslate(input)
        const { data: existing } = await supabase
            .from("user_vocabulary")
            .select("id")
            .eq("user_id", user.id)
            .ilike("term", word.term)
            .limit(1)
        return { word, exists: (existing?.length ?? 0) > 0 }
    } catch (err) {
        console.error("[quick] translate failed:", err)
        return { error: "La IA no respondió. Intenta otra vez." }
    }
}

export async function listQuickTokens(): Promise<QuickToken[]> {
    const supabase = await createClient()
    const { data, error } = await supabase
        .from("api_tokens")
        .select("id, name, created_at, last_used_at")
        .order("created_at", { ascending: false })
    if (error) {
        console.error("[quick] list tokens failed:", error.message)
        return []
    }
    return data ?? []
}

/** Creates a token and returns it in plain text. This is the only time it is visible. */
export async function createQuickToken(name: string): Promise<{ token?: string; error?: string }> {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { error: "Inicia sesión primero." }

    const token = `qp_${randomBytes(32).toString("base64url")}`
    const { error } = await supabase.from("api_tokens").insert({
        user_id: user.id,
        name: name.trim().slice(0, 60) || "iPhone",
        token_hash: createHash("sha256").update(token).digest("hex"),
    })
    if (error) {
        console.error("[quick] create token failed:", error.message)
        return { error: "No se pudo crear el token." }
    }
    return { token }
}

export async function revokeQuickToken(id: string): Promise<{ error?: string }> {
    const supabase = await createClient()
    const { error } = await supabase.from("api_tokens").delete().eq("id", id)
    if (error) {
        console.error("[quick] revoke token failed:", error.message)
        return { error: "No se pudo revocar el token." }
    }
    return {}
}
