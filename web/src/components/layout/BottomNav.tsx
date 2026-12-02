"use client"

import { useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useTranslations } from "next-intl"
import { Tabbar, TabbarLink, Sheet } from "konsta/react"
import { Grid2x2, Languages, ShieldCheck } from "lucide-react"
import { cn } from "@/lib/utils"
import {
    isFocusRoute,
    isNavActive,
    mobileMoreItems,
    mobileTabItems,
    type NavigationItem,
} from "@/lib/navigation"

const MORE_TILE_COLORS: Record<string, string> = {
    grammar: "bg-cielo-100 text-cielo-700",
    culture: "bg-jade-100 text-jade-700",
    profile: "bg-jacaranda-100 text-jacaranda-700",
}

// Inactive tabs in ink instead of Konsta's pure black.
const TAB_COLORS = { textIos: "text-ink-500", textActiveIos: "text-chili-500" }

/** Phone tab bar (Konsta iOS) with a "Mehr" sheet for the remaining sections. */
export function BottomNav({ isAdmin = false }: { isAdmin?: boolean }) {
    const pathname = usePathname()
    const t = useTranslations("nav")
    const [moreOpen, setMoreOpen] = useState(false)

    if (isFocusRoute(pathname)) return null

    const moreActive =
        mobileMoreItems.some((i) => isNavActive(pathname, i.href)) ||
        isNavActive(pathname, "/quick") ||
        isNavActive(pathname, "/admin")

    const moreLinks: (NavigationItem & { label: string; tile: string })[] = [
        ...mobileMoreItems.map((i) => ({
            ...i,
            label: t(i.titleKey),
            tile: MORE_TILE_COLORS[i.titleKey] ?? "bg-masa-100 text-ink-700",
        })),
        {
            titleKey: "quick",
            href: "/quick",
            icon: Languages,
            label: t("quick"),
            tile: "bg-chili-100 text-chili-700",
        },
        ...(isAdmin
            ? [
                  {
                      titleKey: "profile" as const,
                      href: "/admin",
                      icon: ShieldCheck,
                      label: "Admin",
                      tile: "bg-maiz-100 text-maiz-700",
                  },
              ]
            : []),
    ]

    return (
        <div className="md:hidden">
            <Tabbar
                labels
                icons
                className="fixed bottom-0 left-0 z-50"
                colors={{ bgIos: "bg-gradient-to-t from-[var(--surface-bg)] to-transparent" }}
            >
                {mobileTabItems.map((item) => (
                    <TabbarLink
                        key={item.href}
                        component={Link}
                        linkProps={{ href: item.href }}
                        active={!moreOpen && isNavActive(pathname, item.href)}
                        colors={TAB_COLORS}
                        icon={<item.icon className="h-6 w-6" />}
                        label={t(item.titleKey)}
                    />
                ))}
                <TabbarLink
                    component="button"
                    linkProps={{ type: "button", "aria-expanded": moreOpen }}
                    onClick={() => setMoreOpen((o) => !o)}
                    active={moreOpen || moreActive}
                    colors={TAB_COLORS}
                    icon={<Grid2x2 className="h-6 w-6" />}
                    label={t("more")}
                />
            </Tabbar>

            <Sheet
                opened={moreOpen}
                onBackdropClick={() => setMoreOpen(false)}
                className="z-[60] w-full rounded-t-[28px] bg-[var(--surface-bg)]"
            >
                <div className="px-5 pt-3 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
                    <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-ink-200" />
                    <div className="mb-3 font-mono text-[11px] font-bold uppercase tracking-[2px] text-chili-500">
                        {t("more")}
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        {moreLinks.map((item) => {
                            const active = isNavActive(pathname, item.href)
                            return (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    onClick={() => setMoreOpen(false)}
                                    className={cn(
                                        "flex items-center gap-3 rounded-[20px] border bg-white p-3.5 font-body text-[15px] font-bold text-ink-800 transition-transform active:translate-y-[3px]",
                                        active
                                            ? "border-chili-400 shadow-[0_3px_0_var(--chili-400)]"
                                            : "border-ink-100 shadow-[0_3px_0_var(--ink-100)]",
                                    )}
                                >
                                    <span
                                        className={cn(
                                            "flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px]",
                                            item.tile,
                                        )}
                                    >
                                        <item.icon className="h-5 w-5" />
                                    </span>
                                    <span className="leading-tight">{item.label}</span>
                                </Link>
                            )
                        })}
                    </div>
                </div>
            </Sheet>
        </div>
    )
}
