import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Footer } from "@lf/ui/product/Footer";
import { PageTransition } from "@lf/ui/motion/PageTransition";
import "./globals.css";
import "../../../packages/ui/src/motion/motion.css";
import { SiteHeader } from "../components/layout/SiteHeader";

export const metadata: Metadata = {
  title: {
    default: "Lucky Factory — premium upcycled bags",
    template: "%s · Lucky Factory",
  },
  description:
    "Lucky Factory turns your forgotten clothes into unique, premium bags, hand-upcycled in Bordeaux. Personalize your own.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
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
