import { Sidebar } from "@/components/layout/Sidebar"
import { BottomNav } from "@/components/layout/BottomNav"
import { PostHogProvider } from "@/components/PostHogProvider"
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
            <SubscriptionProvider initialIsPremium={initialIsPremium}>
                <div className="flex min-h-dvh flex-col bg-[var(--surface-bg)] md:flex-row">
                    <Sidebar isAdmin={isAdmin} />
                    <main className="min-w-0 flex-1 pb-[calc(5.5rem+env(safe-area-inset-bottom))] md:pb-0">{children}</main>
                    <BottomNav />
                </div>
            </SubscriptionProvider>
        </PostHogProvider>
    )
}
