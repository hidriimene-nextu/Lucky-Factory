"use client";

import { FloatingObjects } from "@lf/ui/three/FloatingObjects";

/** Enveloppe client des objets chromés flottants du hero (étoiles, cœurs, fleurs). */
export function HeroObjects({ className }: { className?: string }) {
  return (
    <FloatingObjects
      className={className}
      density={9}
      interactive
      shapes={["star", "heart", "flower"]}
      seed={7}
    />
  );
}
