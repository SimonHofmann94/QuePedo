import {
    LayoutDashboard,
    Book,
    Library,
    Globe,
    User,
    Dumbbell,
    Gamepad2,
} from "lucide-react"
import type { Messages } from "@chingon/shared"

// Keys into the `nav` catalog namespace — resolved to localized labels at the
// call site via useTranslations("nav"). Keeps titles out of this file so the
// shared catalog is the single source of truth.
export type NavKey = keyof Messages["nav"]

export type NavigationItem = {
    titleKey: NavKey
    href: string
    icon: React.ComponentType<{ className?: string }>
}

export const navigationItems: NavigationItem[] = [
    { titleKey: "dashboard", href: "/dashboard", icon: LayoutDashboard },
    { titleKey: "vocabulary", href: "/vocabulary", icon: Book },
    { titleKey: "grammar", href: "/grammar", icon: Library },
    { titleKey: "exercises", href: "/exercises", icon: Dumbbell },
    { titleKey: "games", href: "/games", icon: Gamepad2 },
    { titleKey: "culture", href: "/culture", icon: Globe },
    { titleKey: "profile", href: "/profile", icon: User },
]

// Phone tab bar: four primary destinations plus a "Mehr" sheet. Seven tabs
// with 9px labels didn't fit an iPhone, so the rest moves into the sheet.
const byKey = (key: NavKey) => navigationItems.find((i) => i.titleKey === key)!

export const mobileTabItems: NavigationItem[] = (
    ["dashboard", "vocabulary", "exercises", "games"] as const
).map(byKey)

export const mobileMoreItems: NavigationItem[] = (
    ["grammar", "culture", "profile"] as const
).map(byKey)

/** Active for the route itself and anything nested under it. */
export function isNavActive(pathname: string, href: string) {
    return pathname === href || pathname.startsWith(`${href}/`)
}

/**
 * Exercise "play" screens run full-screen on phones: no app header or tab bar,
 * so the prompt and the answer field both fit above the iOS keyboard. Each of
 * these screens has its own back button.
 */
export function isFocusRoute(pathname: string) {
    return /^\/exercises\/[^/]+\/play(\/|$)/.test(pathname)
}
