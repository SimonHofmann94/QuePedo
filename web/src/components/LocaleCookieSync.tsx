"use client"

import { useEffect } from "react"
import { useLocale } from "next-intl"
import { LOCALE_COOKIE } from "@/i18n/config"

/**
 * Pins the resolved UI locale in the NEXT_LOCALE cookie when it's missing.
 *
 * i18n/request.ts reads the cookie first and only falls back to an auth check
 * plus a user_profiles read when there is none. The cookie used to be set only
 * by the language switcher, so most users paid that extra DB read before every
 * single page render. After the first page they now take the fast path.
 */
export function LocaleCookieSync() {
    const locale = useLocale()

    useEffect(() => {
        const has = document.cookie
            .split("; ")
            .some((c) => c.startsWith(`${LOCALE_COOKIE}=`))
        if (!has) {
            document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`
        }
    }, [locale])

    return null
}
