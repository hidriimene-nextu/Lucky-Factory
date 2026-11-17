import { listProducts } from "@lf/db/catalog";
import { ReassuranceBar } from "@lf/ui/brand/ReassuranceBar";
import { Commitments } from "../components/home/Commitments";
import { Hero } from "../components/home/Hero";
import { HomeMarquee } from "../components/home/HomeMarquee";
import { HowItWorks } from "../components/home/HowItWorks";
import { NewArrivals } from "../components/home/NewArrivals";

// Data is read on every request (no database needed at build time).
export const dynamic = "force-dynamic";

export default async function HomePage() {
  const newest = (await listProducts({ badge: "nouveaute" })).slice(0, 4);
  return (
    <>
      <Hero />
      <ReassuranceBar />
      <HomeMarquee />
      <NewArrivals products={newest} />
      <HowItWorks />
      <Commitments />
    </>
  );
}
