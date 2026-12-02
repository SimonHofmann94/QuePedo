import { Sidebar } from "@/components/layout/Sidebar"
import { BottomNav } from "@/components/layout/BottomNav"
import { MobileHeader } from "@/components/layout/MobileHeader"
import { KonstaShell } from "@/components/layout/KonstaShell"
import { PostHogProvider } from "@/components/PostHogProvider"
import { LocaleCookieSync } from "@/components/LocaleCookieSync"
import { SubscriptionProvider } from "@/contexts/SubscriptionProvider"
import { getUserAccess } from "@/lib/premium"

export default async function MainLayout({
    children,
}: {
    children: React.ReactNode
}) {
    // Seed the client SubscriptionProvider with the DB-side premium flag so
    // the UI doesn't flash "free" on first paint while RC initialises.
    const { isPremium: initialIsPremium, isAdmin } = await getUserAccess()

    return (
        <PostHogProvider>
            <LocaleCookieSync />
            <SubscriptionProvider initialIsPremium={initialIsPremium}>
                <KonstaShell>
                    <div className="flex min-h-dvh flex-col bg-[var(--surface-bg)] md:flex-row">
                        <Sidebar isAdmin={isAdmin} />
                        <div className="flex min-w-0 flex-1 flex-col">
                            <MobileHeader />
                            <main className="min-w-0 flex-1 pb-[calc(6.5rem+env(safe-area-inset-bottom))] md:pb-0">{children}</main>
                        </div>
                        <BottomNav isAdmin={isAdmin} />
                    </div>
                </KonstaShell>
            </SubscriptionProvider>
        </PostHogProvider>
    )
}
