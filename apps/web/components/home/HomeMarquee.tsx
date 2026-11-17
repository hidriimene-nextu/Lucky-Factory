import { Marquee } from "@lf/ui/motion/Marquee";

const TEXT = "UPCYCLED IN FRANCE ✦ ONE-OF-A-KIND ✦ SECOND LIFE ✦ MADE IN BORDEAUX ✦";

/** Scrolling brand marquee banner. */
export function HomeMarquee() {
  return (
    <div className="border-y border-denim/10 bg-denim py-4 text-ivoire">
      <Marquee speed={28} gap="2.5rem">
        <span className="whitespace-nowrap font-display text-lg tracking-[0.2em] md:text-xl">{TEXT}</span>
        <span className="whitespace-nowrap font-display text-lg tracking-[0.2em] md:text-xl" aria-hidden="true">
          {TEXT}
        </span>
      </Marquee>
    </div>
  );
}
