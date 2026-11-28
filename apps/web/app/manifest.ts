import type { MetadataRoute } from "next";
import { colors } from "@lf/ui/tokens";

/** Manifeste PWA : permet d'installer Lucky Factory sur l'écran d'accueil. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Lucky Factory",
    short_name: "Lucky",
    description:
      "Lucky Factory — one-of-a-kind upcycled bags, personalized and handmade in Boston.",
    lang: "en",
    start_url: "/",
    display: "standalone",
    theme_color: colors.denim,
    background_color: colors.ivoire,
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      // Icône « maskable » : le contenu reste dans la zone de sécurité de 80 %.
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
