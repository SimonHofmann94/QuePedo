"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Navbar } from "konsta/react"
import { Languages } from "lucide-react"
import { useTranslations } from "next-intl"
import { Logo } from "@/components/ui/logo"
import { isFocusRoute } from "@/lib/navigation"

/** Phone-only app bar: sticky, blurred, clears the notch via safe areas. */
export function MobileHeader() {
    const t = useTranslations("nav")
    const pathname = usePathname()

    if (isFocusRoute(pathname)) return null

    return (
        <Navbar
            className="md:hidden"
            colors={{ bgIos: "bg-gradient-to-b from-[var(--surface-bg)] to-transparent" }}
            left={
                <Link href="/dashboard" aria-label="Chingón" className="flex items-center pl-1">
                    <Logo size={30} />
                </Link>
            }
            right={
                <Link
                    href="/quick"
                    aria-label={t("quick")}
                    className="flex h-10 w-10 items-center justify-center rounded-full bg-chili-500 text-white shadow-[0_3px_0_var(--chili-700)] transition-transform active:translate-y-[3px] active:shadow-none"
                >
                    <Languages className="h-5 w-5" />
                </Link>
            }
        />
    )
}
