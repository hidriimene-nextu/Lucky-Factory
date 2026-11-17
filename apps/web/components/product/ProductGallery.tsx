"use client";

import { useState } from "react";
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
 * the main image; clicking zoom opens a full-screen lightbox.
 */
export function ProductGallery({ images, productName, className }: ProductGalleryProps) {
  const [active, setActive] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const current = images[active] ?? images[0];

  return (
    <div className={cx("flex gap-4", className)}>
      {images.length > 1 && (
        <ul role="list" aria-label="Product thumbnails" className="flex shrink-0 flex-col gap-3">
          {images.map((img, i) => (
            <li key={`${img.src}-${i}`}>
              <button
                type="button"
                onClick={() => setActive(i)}
                aria-label={`Show view ${i + 1}`}
                aria-pressed={i === active}
                className={cx(
                  "h-16 w-16 overflow-hidden rounded-xl border-2 bg-[#EEEEF1] transition sm:h-20 sm:w-20",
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

      <div className="relative flex-1 overflow-hidden rounded-3xl bg-ivoire shadow-card">
        {current && (
          <div className="aspect-[4/5] w-full overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={current.src} alt={productName} className="h-full w-full object-cover" />
          </div>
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
          <img src={current.src} alt={productName} className="max-h-full max-w-full rounded-2xl object-contain" />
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
