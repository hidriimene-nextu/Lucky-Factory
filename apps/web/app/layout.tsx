import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Footer } from "@lf/ui/product/Footer";
import { PageTransition } from "@lf/ui/motion/PageTransition";
import "./globals.css";
import "../../../packages/ui/src/motion/motion.css";
import { SiteHeader } from "../components/layout/SiteHeader";
import { CartToast } from "../components/cart/CartToast";
import { CookieBanner } from "../components/consent/CookieBanner";
import { getCurrentUser } from "../lib/auth";

/**
 * Halos d'ambiance "dark chrome Y2K" : posés une seule fois ici (plutôt que
 * dupliqués par page) puisque .ambient-glow est en position:fixed - visible
 * sur tout le site, quelle que soit la page.
 */
function AmbientGlow() {
  return (
    <div className="ambient-glow" aria-hidden="true">
      <span />
      <span />
    </div>
  );
}

export const metadata: Metadata = {
  title: {
    default: "Lucky Factory — premium upcycled bags",
    template: "%s · Lucky Factory",
  },
  description:
    "Lucky Factory turns your forgotten clothes into unique, premium bags, hand-upcycled in Boston. Personalize your own.",
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const user = await getCurrentUser();
  return (
    <html lang="en">
      <body className="min-h-screen bg-nuit font-body text-ivoire antialiased">
        <AmbientGlow />
        <SiteHeader accountHref={user ? "/profil" : "/connexion"} />
        <CartToast />
        <main id="contenu">
          <PageTransition>{children}</PageTransition>
        </main>
        <Footer />
        <CookieBanner />
      </body>
    </html>
  );
}
