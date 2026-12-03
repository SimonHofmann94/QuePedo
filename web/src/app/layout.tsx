import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Analytics } from "@vercel/analytics/next";
import { NextIntlClientProvider } from "next-intl";
import { getLocale } from "next-intl/server";
import "./globals.css";

// Self-hosted (latin subset, variable weights) so builds never download fonts:
// Vercel builds failed when Google Fonts did not answer. Files from
// fonts.googleapis.com, all under the SIL Open Font License.
const fraunces = localFont({
  src: "./fonts/fraunces.woff2",
  variable: "--font-fraunces",
  weight: "400 800",
  display: "swap",
});

const jakarta = localFont({
  src: "./fonts/plus-jakarta-sans.woff2",
  variable: "--font-jakarta",
  weight: "400 800",
  display: "swap",
});

const caprasimo = localFont({
  src: "./fonts/caprasimo.woff2",
  variable: "--font-caprasimo",
  weight: "400",
  display: "swap",
});

const jetbrains = localFont({
  src: "./fonts/jetbrains-mono.woff2",
  variable: "--font-jetbrains",
  weight: "400 700",
  display: "swap",
});

export const metadata: Metadata = {
  title: "¡Qué Pedo! — Habla español como chingón",
  description: "Real slang, real culture, real conversations. Learn the Spanish people actually speak.",
  // iOS "Add to Home Screen": open full-screen like an app (see app/manifest.ts).
  appleWebApp: {
    capable: true,
    title: "Chingón",
    statusBarStyle: "default",
  },
};

// viewport-fit=cover lets env(safe-area-inset-*) report the notch / home-bar
// insets so fixed chrome (BottomNav) can pad around them on iPhone.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#fcf9f3",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = await getLocale();
  return (
    // Font variables sit on <html> so the :root font stacks in globals.css can see them.
    <html
      lang={locale}
      className={`${fraunces.variable} ${jakarta.variable} ${caprasimo.variable} ${jetbrains.variable}`}
    >
      <body className="antialiased">
        <NextIntlClientProvider>
          {children}
          <Analytics />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
