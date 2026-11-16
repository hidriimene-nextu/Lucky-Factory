"use client";

import { useState } from "react";
import { TiltCard } from "@lf/ui/motion/TiltCard";

export interface GalleryImage {
  src: string;
  alt: string;
}

export interface ProductGalleryProps {
  images: GalleryImage[];
}

/** Galerie produit : visuel principal incliné avec zoom au survol, vignettes cliquables. */
export function ProductGallery({ images }: ProductGalleryProps) {
  const [active, setActive] = useState(0);
  const current = images[active] ?? images[0];

  return (
    <div className="flex flex-col gap-4">
      {current && (
        <TiltCard className="overflow-hidden rounded-3xl bg-ivoire shadow-card">
          <div className="group aspect-[4/5] overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={current.src}
              alt={current.alt}
              className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-110"
            />
          </div>
        </TiltCard>
      )}
      {images.length > 1 && (
        <ul className="flex flex-wrap gap-3" aria-label="Vignettes du produit">
          {images.map((img, i) => (
            <li key={`${img.src}-${i}`}>
              <button
                type="button"
                onClick={() => setActive(i)}
                aria-label={`Afficher la vue ${i + 1}`}
                aria-pressed={i === active}
                className={`h-20 w-20 overflow-hidden rounded-xl border-2 transition ${
                  i === active ? "border-denim" : "border-transparent opacity-70 hover:opacity-100"
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={img.src} alt={img.alt} className="h-full w-full object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
