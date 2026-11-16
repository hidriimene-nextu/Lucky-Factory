import { listProducts } from "@lf/db/catalog";
import { Commitments } from "../components/home/Commitments";
import { Hero } from "../components/home/Hero";
import { HomeMarquee } from "../components/home/HomeMarquee";
import { HowItWorks } from "../components/home/HowItWorks";
import { NewArrivals } from "../components/home/NewArrivals";

// Lecture de la base à chaque requête (pas de base nécessaire au build).
export const dynamic = "force-dynamic";

export default async function HomePage() {
  const newest = (await listProducts({ badge: "nouveaute" })).slice(0, 4);
  return (
    <>
      <Hero />
      <HomeMarquee />
      <NewArrivals products={newest} />
      <HowItWorks />
      <Commitments />
    </>
  );
}
