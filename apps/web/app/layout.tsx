import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Footer } from "@lf/ui/product/Footer";
import { PageTransition } from "@lf/ui/motion/PageTransition";
import "./globals.css";
import "../../../packages/ui/src/motion/motion.css";
import { SiteHeader } from "../components/layout/SiteHeader";

export const metadata: Metadata = {
  title: {
    default: "Lucky Factory — sacs upcyclés premium",
    template: "%s · Lucky Factory",
  },
  description:
    "Lucky Factory transforme vos vêtements oubliés en sacs premium et uniques, upcyclés à la main à Bordeaux. Personnalisez le vôtre.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr">
      <body className="min-h-screen bg-ivoire font-body text-denim antialiased">
        <SiteHeader />
        <main id="contenu">
          <PageTransition>{children}</PageTransition>
        </main>
        <Footer />
      </body>
    </html>
  );
}
