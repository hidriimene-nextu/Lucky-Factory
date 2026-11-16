import type { MetadataRoute } from "next";

/** robots.txt : tout est indexable sauf l'administration et l'API. */
export default function robots(): MetadataRoute.Robots {
  // URL publique du site, lue à chaque appel (pas de valeur figée au chargement).
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api"] },
    sitemap: `${base}/sitemap.xml`,
  };
}
