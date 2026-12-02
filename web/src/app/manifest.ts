import type { MetadataRoute } from "next"

// Home-screen web app ("Zum Home-Bildschirm"). Opens straight on the quick
// translator; the rest of the app is one tap away in the bottom nav.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Chingón — Traductor rápido",
    short_name: "Chingón",
    description: "Übersetzen und Vokabeln speichern, in Sekunden.",
    start_url: "/quick",
    display: "standalone",
    background_color: "#fcf9f3",
    theme_color: "#ef5a1c",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  }
}
