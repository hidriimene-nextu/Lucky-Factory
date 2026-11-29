"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { cx } from "@lf/ui/components/cx";

/** One image of the product gallery (source + thumbnail/alt text). */
export interface GalleryImage {
  src: string;
  alt: string;
}

export interface ProductGalleryProps {
  images: GalleryImage[];
  /** Product name, used as the accessible name of the large main image. */
  productName: string;
  className?: string;
}

/**
 * Mockup screen 03 layout: a left column of square thumbnails, a large main
 * image on the right with a circular zoom button. Clicking a thumbnail swaps
 * the main image; clicking zoom opens a full-screen lightbox. Previous / next
 * arrows (on the image and in the lightbox), the keyboard arrow keys and a
 * horizontal swipe on touch screens move from one photo to the next (looping).
 */

function Chevron({ dir }: { dir: "left" | "right" }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d={dir === "left" ? "m14.5 6-6 6 6 6" : "m9.5 6 6 6-6 6"} />
    </svg>
  );
}

const ARROW =
  "absolute top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-ivoire/90 text-denim shadow-soft backdrop-blur-sm transition hover:scale-105 hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-lilas";
export function ProductGallery({ images, productName, className }: ProductGalleryProps) {
  const [active, setActive] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const current = images[active] ?? images[0];
  const count = images.length;
  const many = count > 1;
  const touchX = useRef<number | null>(null);

  const go = useCallback(
    (delta: number) => setActive((i) => (count === 0 ? 0 : (i + delta + count) % count)),
    [count],
  );

  // Flèches du clavier (et Échap pour fermer le zoom) quand la galerie est utilisée.
  useEffect(() => {
    if (!zoomed) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") go(-1);
      else if (e.key === "ArrowRight") go(1);
      else if (e.key === "Escape") setZoomed(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [zoomed, go]);

  const swipe = {
    onTouchStart: (e: React.TouchEvent) => {
      touchX.current = e.touches[0]?.clientX ?? null;
    },
    onTouchEnd: (e: React.TouchEvent) => {
      const start = touchX.current;
      touchX.current = null;
      const end = e.changedTouches[0]?.clientX;
      if (start == null || end == null || Math.abs(end - start) < 40) return;
      go(end < start ? 1 : -1);
    },
  };

  return (
    <div className={cx("flex flex-col-reverse gap-3 sm:flex-row sm:gap-4", className)}>
      {images.length > 1 && (
        <ul
          role="list"
          aria-label="Product thumbnails"
          className="-mx-1 flex shrink-0 gap-2 overflow-x-auto px-1 pb-1 sm:mx-0 sm:flex-col sm:gap-3 sm:overflow-visible sm:px-0 sm:pb-0"
        >
          {images.map((img, i) => (
            <li key={`${img.src}-${i}`}>
              <button
                type="button"
                onClick={() => setActive(i)}
                aria-label={`Show view ${i + 1}`}
                aria-pressed={i === active}
                className={cx(
                  "h-16 w-16 shrink-0 overflow-hidden rounded-xl border-2 bg-[#EEEEF1] transition sm:h-20 sm:w-20",
                  i === active ? "border-denim" : "border-transparent opacity-70 hover:opacity-100",
                )}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={img.src} alt={`Thumbnail ${i + 1}`} className="h-full w-full object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <div
        className="group relative flex-1 overflow-hidden sm:self-start rounded-3xl bg-ivoire shadow-card"
        tabIndex={many ? 0 : undefined}
        aria-roledescription={many ? "carousel" : undefined}
        aria-label={many ? `${productName} photos` : undefined}
        onKeyDown={(e) => {
          if (!many) return;
          if (e.key === "ArrowLeft") go(-1);
          if (e.key === "ArrowRight") go(1);
        }}
        {...(many ? swipe : {})}
      >
        {current && (
          <div className="aspect-[4/5] w-full overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img key={current.src} src={current.src} alt={productName} onClick={() => setZoomed(true)} className="h-full w-full cursor-zoom-in object-cover animate-[fadeIn_.25s_ease-out]" />
          </div>
        )}

        {many && (
          <>
            <button type="button" aria-label="Previous photo" onClick={() => go(-1)} className={cx(ARROW, "left-3")}>
              <Chevron dir="left" />
            </button>
            <button type="button" aria-label="Next photo" onClick={() => go(1)} className={cx(ARROW, "right-3")}>
              <Chevron dir="right" />
            </button>
            <span
              aria-live="polite"
              className="absolute bottom-4 left-4 rounded-full bg-nuit/60 px-3 py-1 text-xs font-semibold tabular-nums text-ivoire backdrop-blur-sm"
            >
              {active + 1} / {count}
            </span>
          </>
        )}

        <button
          type="button"
          aria-label="Zoom image"
          onClick={() => setZoomed(true)}
          className="absolute bottom-4 right-4 inline-flex h-10 w-10 items-center justify-center rounded-full bg-ivoire text-denim shadow-soft transition hover:bg-white"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="h-5 w-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="11" cy="11" r="6.5" />
            <path d="m20 20-3.8-3.8" />
            <path d="M11 8.5v5M8.5 11h5" />
          </svg>
        </button>
      </div>

      {zoomed && current && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${productName} — zoomed view`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-denim/80 p-8"
          onClick={() => setZoomed(false)}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={current.src}
            alt={productName}
            className="max-h-full max-w-full rounded-2xl object-contain"
            onClick={(e) => e.stopPropagation()}
            {...(many ? swipe : {})}
          />
          {many && (
            <>
              <button
                type="button"
                aria-label="Previous photo"
                onClick={(e) => {
                  e.stopPropagation();
                  go(-1);
                }}
                className={cx(ARROW, "left-4 md:left-8")}
              >
                <Chevron dir="left" />
              </button>
              <button
                type="button"
                aria-label="Next photo"
                onClick={(e) => {
                  e.stopPropagation();
                  go(1);
                }}
                className={cx(ARROW, "right-4 md:right-8")}
              >
                <Chevron dir="right" />
              </button>
              <span className="absolute bottom-6 left-1/2 -translate-x-1/2 rounded-full bg-nuit/70 px-3 py-1 text-xs font-semibold tabular-nums text-ivoire">
                {active + 1} / {count}
              </span>
            </>
          )}
          <button
            type="button"
            aria-label="Close zoomed view"
            onClick={() => setZoomed(false)}
            className="absolute right-6 top-6 inline-flex h-10 w-10 items-center justify-center rounded-full bg-ivoire text-denim"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
              <path d="m5 5 14 14M19 5 5 19" />
            </svg>
          </button>
        </div>
      )}
    </div>
  );
}
