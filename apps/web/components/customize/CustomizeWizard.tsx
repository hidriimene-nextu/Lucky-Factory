"use client";

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type ReactNode,
} from "react";
import type { BagModel, FabricAnalysis } from "@lf/core/schemas";
import { DETAIL_PRICES } from "@lf/core/pricing";
import type { CartItem } from "@lf/core/cart";
import { useCart } from "@lf/ui/cart/use-cart";
import { Button } from "@lf/ui/components/Button";
import { Steps } from "@lf/ui/components/Steps";
import { Card } from "@lf/ui/components/Card";
import { Badge } from "@lf/ui/components/Badge";
import { formatPrice, MATERIAL_LABELS } from "@lf/ui/product/format";
import { ChromeFallback } from "@lf/ui/three/ChromeFallback";
import { usePrefersReducedMotion } from "@lf/ui/motion/reduced";
import { PREVIEW_COLORS, type PreviewColor } from "@lf/ai/preview";
import { getImage } from "../../lib/images";

/* -------------------------------------------------------------------------- */
/* Constants and labels                                                       */
/* -------------------------------------------------------------------------- */

/** Labels for the wizard's steps. */
export const WIZARD_STEPS = ["Photo", "Analysis", "Model", "Preview", "Summary"] as const;

/** Accepted file types for the photo. */
const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

/** Maximum photo size (8 MB, matching the server). */
const MAX_BYTES = 8 * 1024 * 1024;

/** Labels for the customization details/add-ons. */
const DETAIL_LABELS: Record<string, string> = {
  "doublure-satin": "Satin lining",
  clous: "Decorative studs",
  "broderie-initiales": "Embroidered initials",
  "chaine-argent": "Silver chain",
  "poche-interieure": "Inner pocket",
};

/** Labels for the handle types. */
const HANDLE_LABELS: Record<string, string> = {
  courte: "Short handles",
  longue: "Long handles",
  bandouliere: "Crossbody strap",
  chaine: "Chain",
  chainette: "Small chain",
};

/** Labels for the fabric condition. */
const ETAT_LABELS: Record<FabricAnalysis["etat"], string> = {
  excellent: "Excellent condition",
  bon: "Good condition",
  use: "Worn",
  abime: "Damaged",
};

/** Brand-charter hex values for the AI Studio colour swatches. */
const COLOR_HEX: Record<PreviewColor, string> = {
  denim: "#122C40",
  "powder-blue": "#C8D6EA",
  ivory: "#F5F1EB",
  lilac: "#C6B5E5",
  silver: "#D9D9DD",
};

/** Labels for the "Create my bag" timeline (screen 04). */
const TIMELINE_STEPS: Array<{ label: string }> = [
  { label: "Drop your garment" },
  { label: "Customize with AI" },
  { label: "Receive your unique bag" },
];

function handleLabel(value: string): string {
  return HANDLE_LABELS[value] ?? value.charAt(0).toUpperCase() + value.slice(1).replace(/-/g, " ");
}

function detailLabel(key: string): string {
  return DETAIL_LABELS[key] ?? key.replace(/-/g, " ");
}

/* -------------------------------------------------------------------------- */
/* Network utilities                                                           */
/* -------------------------------------------------------------------------- */

/** Reads a response's JSON body without throwing. */
async function readJson(res: Response): Promise<Record<string, unknown> | null> {
  try {
    return (await res.json()) as Record<string, unknown>;
  } catch {
    return null;
  }
}

/** Readable error message for a failed response. */
function errorMessage(body: Record<string, unknown> | null, fallback: string): string {
  return body && typeof body.error === "string" && body.error.length > 0 ? body.error : fallback;
}

const NETWORK_ERROR = "Couldn't reach the server. Check your connection and try again.";

/* -------------------------------------------------------------------------- */
/* Petits composants                                                           */
/* -------------------------------------------------------------------------- */

function ErrorAlert({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div
      role="alert"
      className="mt-6 rounded-2xl border border-red-200 bg-red-50/80 p-4 text-sm text-red-900 shadow-soft"
    >
      <p>{children}</p>
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}

function PendingStatus({ label, spin }: { label: string; spin: boolean }) {
  return (
    <div role="status" aria-live="polite" className="flex flex-col items-center gap-4 py-10 text-center">
      <div
        aria-hidden="true"
        className="h-28 w-40"
        style={spin ? { animation: "lf-wizard-spin 2.4s linear infinite" } : undefined}
      >
        <ChromeFallback label="" />
      </div>
      <p className="font-display text-lg text-denim">{label}</p>
    </div>
  );
}

function StepIllustration({ step }: { step: number }) {
  const img = getImage(`step-${step + 1}`);
  return (
    // Decorative illustration: empty alt text.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={img.src}
      alt=""
      aria-hidden="true"
      className="hidden h-40 w-full rounded-3xl object-cover shadow-soft md:block"
    />
  );
}

function StepHeading({ title, intro }: { title: string; intro: string }) {
  return (
    <header className="mb-6">
      <h2 className="font-display text-2xl text-denim sm:text-3xl">{title}</h2>
      <p className="mt-2 max-w-xl text-sm text-denim/70">{intro}</p>
    </header>
  );
}

/** Screen 04 — 3-step "Drop / Customize with AI / Receive" timeline. */
function WizardTimeline() {
  return (
    <ol
      data-testid="wizard-timeline"
      className="mt-10 grid grid-cols-3 gap-3 text-center font-body text-xs text-denim/80"
    >
      {TIMELINE_STEPS.map((s, i) => (
        <li key={s.label} data-testid="timeline-step" className="flex flex-col items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-full border border-lilas-deep bg-lilas/40 font-display text-sm text-denim">
            {i + 1}
          </span>{" "}
          <span className="leading-tight">{s.label}</span>
        </li>
      ))}
    </ol>
  );
}

/** Screen 05 — carousel of generated preview images, with prev/next arrows and dots. */
function PreviewCarousel({
  slides,
  index,
  onPrev,
  onNext,
  onSelect,
  alt,
}: {
  slides: string[];
  index: number;
  onPrev: () => void;
  onNext: () => void;
  onSelect: (i: number) => void;
  alt: string;
}) {
  const current = slides[index];
  return (
    <div className="relative">
      <div className="flex items-center gap-3">
        <button
          type="button"
          aria-label="Previous"
          onClick={onPrev}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-argent bg-white/80 text-denim shadow-soft transition-colors duration-300 hover:border-lilas"
        >
          ‹
        </button>
        <div className="aspect-square w-full flex-1 overflow-hidden rounded-3xl bg-white/60 shadow-card">
          {current && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={current} alt={alt} className="h-full w-full object-cover" />
          )}
        </div>
        <button
          type="button"
          aria-label="Next"
          onClick={onNext}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-argent bg-white/80 text-denim shadow-soft transition-colors duration-300 hover:border-lilas"
        >
          ›
        </button>
      </div>
      <div className="mt-4 flex items-center justify-center gap-2">
        {slides.map((_, i) => (
          <button
            key={i}
            type="button"
            data-testid="carousel-dot"
            aria-label={`Image ${i + 1}`}
            aria-current={i === index ? "true" : undefined}
            onClick={() => onSelect(i)}
            className={`h-2 w-2 rounded-full transition-colors duration-300 ${
              i === index ? "bg-denim" : "bg-argent"
            }`}
          />
        ))}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Assistant                                                                   */
/* -------------------------------------------------------------------------- */

export interface CustomizeWizardProps {
  /** Available bag models. */
  models: BagModel[];
}

interface PreviewResult {
  url: string;
  price: number;
}

interface CreatedCustomization {
  id: string;
  price: number;
  name: string;
}

export function CustomizeWizard({ models }: CustomizeWizardProps) {
  const reduced = usePrefersReducedMotion();
  const { add } = useCart();
  const inputId = useId();

  const [step, setStep] = useState(0);

  // Step 1: photo.
  const [file, setFile] = useState<File | null>(null);
  const [localPreview, setLocalPreview] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  // Step 2: analysis.
  const [analyzing, setAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState<FabricAnalysis | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [analysisError, setAnalysisError] = useState<string | null>(null);

  // Step 3: model.
  const [modelId, setModelId] = useState<string | null>(models[0]?.id ?? null);
  const [anses, setAnses] = useState<string>(models[0]?.handleOptions[0] ?? "");
  const [details, setDetails] = useState<string[]>([]);

  // Step 4: preview.
  const [previewing, setPreviewing] = useState(false);
  const [preview, setPreview] = useState<PreviewResult | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);

  // AI Studio (screen 05): chosen color, history of generated previews.
  const [selectedColor, setSelectedColor] = useState<PreviewColor>(PREVIEW_COLORS[0]);
  const [previewHistory, setPreviewHistory] = useState<PreviewResult[]>([]);
  const [carouselIndex, setCarouselIndex] = useState(0);

  // Step 5: summary.
  const [submitting, setSubmitting] = useState(false);
  const [created, setCreated] = useState<CreatedCustomization | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const model = models.find((m) => m.id === modelId) ?? null;

  // Releases the local preview URL.
  useEffect(() => {
    return () => {
      if (localPreview && typeof URL !== "undefined" && typeof URL.revokeObjectURL === "function") {
        URL.revokeObjectURL(localPreview);
      }
    };
  }, [localPreview]);

  /* ----------------------------- Step 1 ------------------------------------ */

  const acceptFile = useCallback((f: File | null | undefined) => {
    setAnalysisError(null);
    if (!f) return;
    if (!(ACCEPTED_TYPES as readonly string[]).includes(f.type)) {
      setFile(null);
      setLocalPreview(null);
      setFileError("Unsupported format: choose a JPEG, PNG or WebP image.");
      return;
    }
    if (f.size > MAX_BYTES) {
      setFile(null);
      setLocalPreview(null);
      setFileError("Image too large: the maximum size is 8 MB.");
      return;
    }
    setFileError(null);
    setFile(f);
    let url: string | null = null;
    try {
      if (typeof URL !== "undefined" && typeof URL.createObjectURL === "function") {
        url = URL.createObjectURL(f);
      }
    } catch {
      url = null;
    }
    setLocalPreview(url);
  }, []);

  const onInputChange = (e: ChangeEvent<HTMLInputElement>) => acceptFile(e.target.files?.[0]);

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    acceptFile(e.dataTransfer?.files?.[0]);
  };

  const resetPhoto = () => {
    setFile(null);
    setLocalPreview(null);
    setAnalysis(null);
    setImageUrl(null);
    setAnalysisError(null);
    setFileError(null);
    if (inputRef.current) inputRef.current.value = "";
    setStep(0);
  };

  /* ----------------------------- Step 2 ------------------------------------ */

  const analyze = async () => {
    if (!file) return;
    setStep(1);
    setAnalyzing(true);
    setAnalysis(null);
    setImageUrl(null);
    setAnalysisError(null);
    try {
      const form = new FormData();
      form.append("image", file, file.name);
      const res = await fetch("/api/analyze", { method: "POST", body: form });
      const body = await readJson(res);
      if (!res.ok) {
        setAnalysisError(errorMessage(body, "The analysis of your photo failed. Please try again."));
        return;
      }
      const result = body?.analysis as FabricAnalysis | undefined;
      const url = body?.imageUrl;
      if (!result || typeof url !== "string") {
        setAnalysisError("Unexpected response from the server. Please try again.");
        return;
      }
      setAnalysis(result);
      setImageUrl(url);
    } catch {
      setAnalysisError(NETWORK_ERROR);
    } finally {
      setAnalyzing(false);
    }
  };

  /* ----------------------------- Step 3 ------------------------------------ */

  const selectModel = (m: BagModel) => {
    setModelId(m.id);
    if (!m.handleOptions.includes(anses)) setAnses(m.handleOptions[0] ?? "");
  };

  const toggleDetail = (key: string) => {
    setDetails((prev) => (prev.includes(key) ? prev.filter((d) => d !== key) : [...prev, key]));
  };

  const estimate = model
    ? model.basePrice + details.reduce((sum, d) => sum + (DETAIL_PRICES[d] ?? 0), 0)
    : null;

  /* ----------------------------- Step 4 ------------------------------------ */

  /**
   * Triggers POST /api/preview. Used both by the original
   * "Model → Preview" step (with `advance: true`) and by the AI Studio
   * screen (manual or automatic regeneration after analysis), which
   * accumulates generated versions in `previewHistory` for the carousel.
   */
  const runPreview = useCallback(
    async (opts: { color?: PreviewColor; advance?: boolean } = {}): Promise<PreviewResult | null> => {
      if (!model || !imageUrl || !anses) return null;
      if (opts.advance) {
        setStep(3);
        setPreview(null);
      }
      setPreviewing(true);
      setPreviewError(null);
      setCreated(null);
      setSubmitError(null);
      const color = opts.color ?? selectedColor;
      try {
        const res = await fetch("/api/preview", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ imageUrl, bagModelId: model.id, options: { anses, details, color } }),
        });
        const body = await readJson(res);
        if (!res.ok) {
          setPreviewError(errorMessage(body, "Generating the preview failed. Please try again."));
          return null;
        }
        if (!body || typeof body.url !== "string" || typeof body.price !== "number") {
          setPreviewError("Unexpected response from the server. Please try again.");
          return null;
        }
        const result: PreviewResult = { url: body.url, price: body.price };
        setPreview(result);
        setPreviewHistory((prev) => {
          const next = [...prev, result];
          setCarouselIndex(next.length - 1);
          return next;
        });
        return result;
      } catch {
        setPreviewError(NETWORK_ERROR);
        return null;
      } finally {
        setPreviewing(false);
      }
    },
    [model, imageUrl, anses, details, selectedColor],
  );

  /* ----------------------------- Step 5 ------------------------------------ */

  const addToCart = async (previewOverride?: PreviewResult) => {
    const current = previewOverride ?? preview;
    if (!model || !imageUrl || !analysis || !current) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const res = await fetch("/api/customizations", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          imageUrl,
          analysis,
          previewUrl: current.url,
          bagModelId: model.id,
          options: { anses, details },
        }),
      });
      const body = await readJson(res);
      if (!res.ok) {
        setSubmitError(errorMessage(body, "Your request couldn't be saved. Please try again."));
        return;
      }
      if (!body || typeof body.id !== "string" || typeof body.price !== "number") {
        setSubmitError("Unexpected response from the server. Please try again.");
        return;
      }
      const name = typeof body.name === "string" ? body.name : `Custom bag – ${model.name}`;
      const item: CartItem = {
        key: `customization:${body.id}`,
        kind: "customization",
        productId: null,
        customizationId: body.id,
        name,
        unitPrice: body.price,
        quantity: 1,
        imageKey: `custom:${body.id}`,
        isUnique: true,
      };
      add(item);
      setCreated({ id: body.id, price: body.price, name });
    } catch {
      setSubmitError(NETWORK_ERROR);
    } finally {
      setSubmitting(false);
    }
  };

  /** Generates a preview if needed, then adds it to the cart (the "Save design" button). */
  const saveDesign = async () => {
    const result = preview ?? (await runPreview());
    if (!result) return;
    await addToCart(result);
  };

  /* ----------------------------- Rendu ------------------------------------ */

  let content: ReactNode;

  if (step === 0) {
    content = (
      <div className="grid gap-8 md:grid-cols-[1fr_16rem]">
        <div>
          <Badge kind="upcycle" className="mb-4">
            CREATE MY BAG
          </Badge>
          <header className="mb-6">
            <h2 className="font-display text-2xl text-denim sm:text-3xl">Drop your garment</h2>
            <p className="mt-2 max-w-xl text-sm text-denim/70">
              Give a second life to a piece of clothing you love and turn it into a unique bag. Accepted formats:
              JPEG, PNG or WebP, 8 MB max.
            </p>
          </header>
          <div
            data-testid="drop-zone"
            data-tone="lilac"
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
            data-dragging={dragging ? "true" : undefined}
            style={{ borderStyle: "dashed" }}
            className={`relative flex flex-col items-center justify-center gap-4 rounded-3xl border-2 border-dashed p-8 text-center transition-colors duration-300 ${
              dragging ? "border-lilas-deep bg-lilas/30" : "border-lilas-deep/60 bg-white/60 hover:border-lilas"
            }`}
          >
            {localPreview ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={localPreview}
                alt="Your garment"
                className="h-48 w-48 rounded-2xl object-cover shadow-card"
              />
            ) : (
              <span aria-hidden="true" className="text-4xl text-lilas-deep">
                ✦
              </span>
            )}
            <label htmlFor={inputId} className="cursor-pointer font-display text-lg text-denim underline-offset-4 hover:underline">
              Drag &amp; drop your photo here or click to browse.
            </label>
            {file && <p className="text-xs text-denim/60">{file.name}</p>}
            <input
              ref={inputRef}
              id={inputId}
              type="file"
              name="image"
              accept={ACCEPTED_TYPES.join(",")}
              onChange={onInputChange}
              aria-label="Photo of your garment"
              className="sr-only"
            />
          </div>
          {fileError && <ErrorAlert>{fileError}</ErrorAlert>}
          <div className="mt-8 flex justify-end">
            <Button onClick={analyze} disabled={!file} aria-label="Analyze my garment">
              Analyze my garment
            </Button>
          </div>
          <WizardTimeline />
        </div>
        <StepIllustration step={0} />
      </div>
    );
  } else if (step === 1) {
    const studioSlides =
      previewHistory.length > 0
        ? previewHistory.map((p) => p.url)
        : imageUrl
          ? [imageUrl]
          : localPreview
            ? [localPreview]
            : [];
    const studioIndex = Math.min(carouselIndex, Math.max(studioSlides.length - 1, 0));
    const moveSlide = (delta: number) => {
      if (studioSlides.length === 0) return;
      setCarouselIndex((i) => (i + delta + studioSlides.length) % studioSlides.length);
    };
    content = (
      <div>
        <StepHeading
          title="Fabric analysis"
          intro="Our AI studies the material, condition and colors of your garment."
        />
        {analyzing && <PendingStatus label="Analyzing your fabric…" spin={!reduced} />}
        {analysisError && (
          <ErrorAlert
            action={
              <Button variant="outline" onClick={resetPhoto}>
                Try another photo
              </Button>
            }
          >
            {analysisError}
          </ErrorAlert>
        )}
        {analysis && (
          <div className="grid gap-6 md:grid-cols-[12rem_1fr]">
            {localPreview && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={localPreview} alt="Your garment" className="h-48 w-48 rounded-2xl object-cover shadow-card" />
            )}
            <Card>
              <dl className="grid gap-4 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-xs uppercase tracking-[0.14em] text-denim/60">Fabric</dt>
                  <dd className="mt-1 font-display text-lg">{MATERIAL_LABELS[analysis.matiere] ?? analysis.matiere}</dd>
                </div>
                <div>
                  <dt className="text-xs uppercase tracking-[0.14em] text-denim/60">Condition</dt>
                  <dd className="mt-1 font-display text-lg">{ETAT_LABELS[analysis.etat] ?? analysis.etat}</dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-xs uppercase tracking-[0.14em] text-denim/60">Colors</dt>
                  <dd className="mt-2 flex flex-wrap gap-2">
                    {analysis.couleurs.map((c) => (
                      <span key={c} className="rounded-full border border-argent bg-white px-3 py-1 text-xs">
                        {c}
                      </span>
                    ))}
                  </dd>
                </div>
                {analysis.adapte && (
                  <div className="sm:col-span-2">
                    <dt className="text-xs uppercase tracking-[0.14em] text-denim/60">Our take</dt>
                    <dd className="mt-1">{analysis.raison}</dd>
                  </div>
                )}
              </dl>
            </Card>
          </div>
        )}
        {analysis?.adapte && (
          <section className="mt-10 rounded-[1.75rem] border border-argent/60 bg-white/70 p-6 shadow-soft sm:p-8">
            <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-2xl text-denim sm:text-3xl">AI Studio ✦</h2>
              <Badge kind="edition-limitee">Preview only</Badge>
            </header>
            <p className="mb-6 max-w-xl text-sm text-denim/70">
              Our AI transforms your garment into a unique bag and suggests the best styles, colors and
              materials.
            </p>
            <div className="grid gap-8 md:grid-cols-[1fr_16rem]">
              <PreviewCarousel
                slides={studioSlides}
                index={studioIndex}
                onPrev={() => moveSlide(-1)}
                onNext={() => moveSlide(1)}
                onSelect={(i) => setCarouselIndex(i)}
                alt={model ? `Preview of your ${model.name}` : "Preview of your bag"}
              />
              <div className="flex flex-col gap-6">
                <div>
                  <h3 className="mb-3 text-xs uppercase tracking-[0.14em] text-denim/60">Bag shape</h3>
                  <div className="flex flex-wrap gap-3">
                    {models.map((m) => {
                      const selected = m.id === modelId;
                      const img = getImage(m.imageKey);
                      return (
                        <button
                          key={m.id}
                          type="button"
                          data-testid={`bag-shape-${m.slug}`}
                          aria-pressed={selected}
                          onClick={() => selectModel(m)}
                          title={m.name}
                          className={`flex h-14 w-14 items-center justify-center rounded-2xl border bg-white transition-all duration-300 ${
                            selected ? "border-lilas-deep ring-2 ring-lilas" : "border-argent/70 hover:border-lilas"
                          }`}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={img.src} alt={m.name} className="h-10 w-10 rounded-xl object-cover" />
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <h3 className="mb-3 text-xs uppercase tracking-[0.14em] text-denim/60">Main color</h3>
                  <div className="flex flex-wrap gap-3">
                    {PREVIEW_COLORS.map((c) => {
                      const selected = selectedColor === c;
                      return (
                        <button
                          key={c}
                          type="button"
                          data-testid={`color-swatch-${c}`}
                          aria-pressed={selected}
                          aria-label={c}
                          title={c}
                          onClick={() => setSelectedColor(c)}
                          style={{ backgroundColor: COLOR_HEX[c] }}
                          className={`h-8 w-8 rounded-full border-2 transition-all duration-300 ${
                            selected ? "border-denim ring-2 ring-lilas-deep" : "border-white shadow-soft"
                          }`}
                        />
                      );
                    })}
                  </div>
                  <span data-testid="selected-color" className="sr-only">
                    {selectedColor}
                  </span>
                </div>

                <div data-testid="material-panel">
                  <h3 className="mb-3 text-xs uppercase tracking-[0.14em] text-denim/60">Material</h3>
                  <span className="inline-flex items-center rounded-full border border-denim bg-denim/90 px-4 py-1.5 text-sm text-ivoire">
                    {MATERIAL_LABELS[analysis.matiere] ?? analysis.matiere}
                  </span>
                </div>
              </div>
            </div>

            {previewError && <ErrorAlert>{previewError}</ErrorAlert>}

            <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
              <Button
                variant="primary"
                onClick={() => runPreview()}
                disabled={previewing || !model || !imageUrl || !anses}
              >
                Generate a new version
              </Button>
              <Button
                variant="outline"
                onClick={() => saveDesign()}
                disabled={submitting || previewing || !model || !imageUrl || !anses}
              >
                Save design
              </Button>
            </div>
          </section>
        )}
        {analysis && !analysis.adapte && (
          <ErrorAlert
            action={
              <Button variant="outline" onClick={resetPhoto}>
                Try another photo
              </Button>
            }
          >
            Unfortunately, this fabric isn&apos;t suitable for making a bag. {analysis.raison}
          </ErrorAlert>
        )}
        {!analyzing && (
          <div className="mt-8 flex flex-wrap justify-between gap-3">
            <Button variant="ghost" onClick={resetPhoto}>
              Change photo
            </Button>
            {analysis?.adapte && (
              <Button onClick={() => setStep(2)} disabled={!imageUrl}>
                Continue
              </Button>
            )}
          </div>
        )}
      </div>
    );
  } else if (step === 2) {
    content = (
      <div>
        <StepHeading
          title="Choose your model"
          intro="Select the shape of your future bag, its handles and the finishes that will make it unique."
        />
        {models.length === 0 ? (
          <ErrorAlert>No models are available right now. Check back soon!</ErrorAlert>
        ) : (
          <fieldset>
            <legend className="mb-3 text-xs uppercase tracking-[0.14em] text-denim/60">Model</legend>
            <div className="grid gap-4 sm:grid-cols-2">
              {models.map((m) => {
                const checked = m.id === modelId;
                const img = getImage(m.imageKey);
                return (
                  <label
                    key={m.id}
                    className={`flex cursor-pointer gap-4 rounded-3xl border bg-white/80 p-4 shadow-soft transition-all duration-300 hover:-translate-y-0.5 hover:shadow-card ${
                      checked ? "border-lilas-deep ring-2 ring-lilas" : "border-argent/70"
                    }`}
                  >
                    <input
                      type="radio"
                      name="bag-model"
                      value={m.id}
                      checked={checked}
                      onChange={() => selectModel(m)}
                      className="sr-only"
                    />
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={img.src} alt="" aria-hidden="true" className="h-20 w-20 rounded-2xl object-cover" />
                    <span className="flex flex-col">
                      <span className="font-display text-lg text-denim">{m.name}</span>
                      <span className="text-xs text-denim/60">
                        {m.sizeCm.w} × {m.sizeCm.h} × {m.sizeCm.d} cm
                      </span>
                      <span className="mt-auto text-sm font-medium">from {formatPrice(m.basePrice)}</span>
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>
        )}

        {model && (
          <fieldset className="mt-8">
            <legend className="mb-3 text-xs uppercase tracking-[0.14em] text-denim/60">Handles</legend>
            <div className="flex flex-wrap gap-3">
              {model.handleOptions.map((h) => (
                <label
                  key={h}
                  className={`cursor-pointer rounded-full border px-4 py-2 text-sm transition-colors duration-300 ${
                    anses === h ? "border-denim bg-denim text-ivoire" : "border-argent bg-white hover:border-lilas"
                  }`}
                >
                  <input
                    type="radio"
                    name="anses"
                    value={h}
                    checked={anses === h}
                    onChange={() => setAnses(h)}
                    className="sr-only"
                  />
                  {handleLabel(h)}
                </label>
              ))}
            </div>
          </fieldset>
        )}

        <fieldset className="mt-8">
          <legend className="mb-3 text-xs uppercase tracking-[0.14em] text-denim/60">Details</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {Object.entries(DETAIL_PRICES).map(([key, price]) => (
              <label
                key={key}
                className="flex cursor-pointer items-center gap-3 rounded-2xl border border-argent/70 bg-white/80 px-4 py-3 text-sm transition-colors duration-300 hover:border-lilas"
              >
                <input
                  type="checkbox"
                  name={`detail-${key}`}
                  value={key}
                  checked={details.includes(key)}
                  onChange={() => toggleDetail(key)}
                  className="h-4 w-4 accent-[#8E74C4]"
                />
                <span className="flex-1">{detailLabel(key)}</span>
                <span className="text-denim/70">+ {formatPrice(price)}</span>
              </label>
            ))}
          </div>
        </fieldset>

        {estimate !== null && (
          <p className="mt-6 text-sm text-denim/70">
            Estimate: <strong className="text-denim">{formatPrice(estimate)}</strong> (final price calculated at
            preview)
          </p>
        )}

        <div className="mt-8 flex flex-wrap justify-between gap-3">
          <Button variant="ghost" onClick={() => setStep(1)}>
            Back to analysis
          </Button>
          <Button onClick={() => runPreview({ advance: true })} disabled={!model || !anses || !imageUrl}>
            See preview
          </Button>
        </div>
      </div>
    );
  } else if (step === 3) {
    content = (
      <div>
        <StepHeading
          title="Your preview"
          intro="Here's what your bag could look like. Adjust your choices or confirm to continue."
        />
        {previewing && <PendingStatus label="Creating your preview…" spin={!reduced} />}
        {previewError && (
          <ErrorAlert
            action={
              <div className="flex flex-wrap gap-3">
                <Button variant="outline" onClick={() => runPreview({ advance: true })}>
                  Try again
                </Button>
                <Button variant="ghost" onClick={() => setStep(2)}>
                  Edit
                </Button>
              </div>
            }
          >
            {previewError}
          </ErrorAlert>
        )}
        {preview && model && (
          <>
            <div className="grid items-center gap-8 md:grid-cols-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={preview.url}
                alt={`Preview of your ${model.name} bag`}
                className="aspect-square w-full rounded-3xl object-cover shadow-card"
              />
              <div>
                <Badge kind="upcycle">One of a kind</Badge>
                <p className="mt-4 font-display text-2xl">{model.name}</p>
                <p className="mt-1 text-sm text-denim/70">
                  {handleLabel(anses)}
                  {details.length > 0 ? ` · ${details.map(detailLabel).join(", ")}` : ""}
                </p>
                <p className="mt-6 font-display text-3xl text-denim">{formatPrice(preview.price)}</p>
              </div>
            </div>
            <div className="mt-8 flex flex-wrap justify-between gap-3">
              <Button variant="outline" onClick={() => setStep(2)}>
                Edit
              </Button>
              <Button onClick={() => setStep(4)}>Confirm</Button>
            </div>
          </>
        )}
      </div>
    );
  } else {
    content = (
      <div>
        <StepHeading
          title="Summary"
          intro="Check your creation before adding it to the cart. Our workshop will craft it by hand."
        />
        {model && preview && analysis ? (
          <Card className="grid gap-6 md:grid-cols-[10rem_1fr]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={preview.url} alt="" aria-hidden="true" className="h-40 w-40 rounded-2xl object-cover" />
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs uppercase tracking-[0.14em] text-denim/60">Model</dt>
                <dd className="mt-1 font-display text-lg">{model.name}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-[0.14em] text-denim/60">Fabric</dt>
                <dd className="mt-1">
                  {MATERIAL_LABELS[analysis.matiere] ?? analysis.matiere} · {ETAT_LABELS[analysis.etat]}
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-[0.14em] text-denim/60">Handles</dt>
                <dd className="mt-1">{handleLabel(anses)}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-[0.14em] text-denim/60">Details</dt>
                <dd className="mt-1">{details.length > 0 ? details.map(detailLabel).join(", ") : "None"}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs uppercase tracking-[0.14em] text-denim/60">Price</dt>
                <dd className="mt-1 font-display text-2xl">{formatPrice(created?.price ?? preview.price)}</dd>
              </div>
            </dl>
          </Card>
        ) : (
          <ErrorAlert>Your creation is incomplete. Go back to the previous step.</ErrorAlert>
        )}
        {submitting && (
          <p role="status" className="mt-4 text-sm text-denim/70">
            Saving your request…
          </p>
        )}
        {submitError && <ErrorAlert>{submitError}</ErrorAlert>}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
          {created ? (
            <>
              <p className="text-sm text-denim">Your bag has been added to the cart.</p>
              <Button href="/panier">View my cart</Button>
            </>
          ) : (
            <>
              <Button variant="ghost" onClick={() => setStep(3)}>
                Back to preview
              </Button>
              <Button onClick={() => addToCart()} disabled={submitting || !model || !preview || !analysis}>
                Add to cart
              </Button>
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <section aria-label="Customize your bag" className="mx-auto w-full max-w-4xl">
      <style>{`
        @keyframes lf-wizard-in { from { opacity: 0; transform: translate3d(0, 16px, 0); } to { opacity: 1; transform: none; } }
        @keyframes lf-wizard-spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        @media (prefers-reduced-motion: reduce) {
          [data-wizard-panel], [data-wizard-panel] * { animation: none !important; }
        }
      `}</style>
      <Steps steps={[...WIZARD_STEPS]} current={step} className="mb-10 flex-wrap" />
      <div
        key={step}
        data-wizard-panel=""
        data-step={WIZARD_STEPS[step]}
        className="rounded-[2rem] border border-argent/60 bg-white/70 p-6 shadow-card backdrop-blur-sm sm:p-10"
        style={reduced ? undefined : { animation: "lf-wizard-in 0.5s cubic-bezier(0.22, 1, 0.36, 1) both" }}
      >
        {content}
      </div>
    </section>
  );
}

export default CustomizeWizard;
