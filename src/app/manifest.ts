import type { MetadataRoute } from "next";

// Lejon instalimin si aplikacion në telefon ("Shto në ekranin kryesor"). Klientët e hapin
// portalin me një prekje dhe fotografojnë faturat direkt me kamerën.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Kontabilisti",
    short_name: "Kontabilisti",
    description: "Dërgo faturat dhe dokumentet te kontabilisti yt — edhe me një foto nga telefoni.",
    start_url: "/login",
    scope: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#4f46e5",
    lang: "sq",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
