"use client"

import { App } from "konsta/react"

/**
 * Konsta UI provider (iOS theme) for the logged-in app. Konsta only drives
 * the phone chrome (tab bar, header, sheets); page content keeps the
 * ¡Qué Pedo! components.
 */
export function KonstaShell({ children }: { children: React.ReactNode }) {
    return (
        <App theme="ios" dark={false} safeAreas className="k-chingon min-h-dvh">
            {children}
        </App>
    )
}
