import { cache } from 'react'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

export async function createClient() {
    const cookieStore = await cookies()

    return createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        {
            cookies: {
                getAll() {
                    return cookieStore.getAll()
                },
                setAll(cookiesToSet) {
                    try {
                        cookiesToSet.forEach(({ name, value, options }) =>
                            cookieStore.set(name, value, options)
                        )
                    } catch {
                        // The `setAll` method was called from a Server Component.
                        // This can be ignored if you have middleware refreshing
                        // user sessions.
                    }
                },
            },
        }
    )
}

/**
 * `supabase.auth.getUser()`, deduplicated per server render.
 *
 * getUser() is a network round-trip to Supabase Auth. One page render used to
 * call it 5–8 times (root layout locale, (main) layout access check, then once
 * inside every action the page awaits), and the calls ran one after another.
 * React's `cache()` memoizes for the lifetime of a single RSC request, so all
 * of those now share one round-trip. Outside a render (server actions, route
 * handlers) `cache()` does not memoize, so each call still verifies fresh.
 * Same return shape as getUser(), so it is a drop-in replacement.
 */
export const getAuthUser = cache(async () => {
    const supabase = await createClient()
    return supabase.auth.getUser()
})
