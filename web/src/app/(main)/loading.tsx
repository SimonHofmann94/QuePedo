/**
 * Instant placeholder for every page under (main).
 *
 * Without a loading boundary, tapping a tab did nothing visible until the
 * server had finished all of the page's Supabase reads. With it, Next.js
 * swaps the content area for this skeleton right away (the tab bar and
 * header stay), and <Link> prefetching can load this shell ahead of the tap.
 */
export default function MainLoading() {
    return (
        <div className="p-6 md:p-10" aria-busy="true" aria-live="polite">
            <span className="sr-only">Cocinando…</span>
            <div className="mx-auto max-w-7xl animate-pulse">
                <div className="h-3 w-24 rounded-full bg-masa-100" />
                <div className="mt-3 h-10 w-2/3 max-w-sm rounded-md bg-masa-100" />
                <div className="mt-3 h-4 w-1/2 max-w-xs rounded-full bg-masa-100" />
                <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {Array.from({ length: 3 }).map((_, i) => (
                        <div
                            key={i}
                            className="h-36 rounded-lg border border-ink-100 bg-white"
                        />
                    ))}
                </div>
            </div>
        </div>
    )
}
