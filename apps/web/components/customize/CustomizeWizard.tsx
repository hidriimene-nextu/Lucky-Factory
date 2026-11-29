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

/* -------------------------------------------------------------------------- */
/* Constants and labels                                                       */
/* -------------------------------------------------------------------------- */

/**
 * Labels for the wizard's steps. Every bag we make shares the same shape, so
 * there is no "pick a model" step anymore: step 3 only covers handles and
 * optional details (the only things that add to the base price).
 */
export const WIZARD_STEPS = ["Photo", "Analysis", "Options", "Preview", "Summary"] as const;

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

function StepHeading({ title, intro }: { title: string; intro: string }) {
  return (
    <header className="mb-6">
      <h2 className="font-display text-2xl text-denim sm:text-3xl">{title}</h2>
      <p className="mt-2 max-w-xl text-sm text-denim/70">{intro}</p>
    </header>
  );
}

/* -------------------------------------------------------------------------- */
/* Assistant                                                                   */
/* -------------------------------------------------------------------------- */

export interface CustomizeWizardProps {
  /**
   * The single bag shape every custom order is made from (every bag we make
   * shares the same shape, so the customer no longer picks a model).
   * `null` only if no bag model exists in the catalog yet.
   */
  model: BagModel | null;
  /**
   * Is the visitor signed in? Guests can analyse a garment and generate one
   * free preview; they're asked to sign in only when adding the bag to the
   * cart (their design is kept and added automatically afterwards).
   */
  signedIn?: boolean;
}

/** sessionStorage key of a guest's design waiting for them to sign in. */
const PENDING_KEY = "lf-pending-creation";

/** Where a guest is sent to sign in, then brought back to finish adding their bag. */
const SIGN_IN_TO_ADD = `/connexion?next=${encodeURIComponent("/personnaliser?reprendre=1")}&raison=panier`;

interface PendingCreation {
  imageUrl: string;
  analysis: FabricAnalysis;
  anses: string;
  details: string[];
  preview: PreviewResult;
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

export function CustomizeWizard({ model, signedIn = true }: CustomizeWizardProps) {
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

  // Step 3: options (handles + details; the shape itself is fixed).
  const [anses, setAnses] = useState<string>(model?.handleOptions[0] ?? "");
  const [details, setDetails] = useState<string[]>([]);

  // Step 4: preview.
  const [previewing, setPreviewing] = useState(false);
  const [preview, setPreview] = useState<PreviewResult | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);

  // AI Studio (screen 05): chosen color, history of generated previews.
  const [selectedColor, setSelectedColor] = useState<PreviewColor>(PREVIEW_COLORS[0]);
  const [previewHistory, setPreviewHistory] = useState<PreviewResult[]>([]);
  const [carouselIndex, setCarouselIndex] = useState(0);

  // A guest who used their free try is invited to sign in.
  const [needsSignIn, setNeedsSignIn] = useState(false);

  // Step 5: summary.
  const [submitting, setSubmitting] = useState(false);
  const [created, setCreated] = useState<CreatedCustomization | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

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
        if (body?.code === "guest_limit") setNeedsSignIn(true);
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
          body: JSON.stringify({
            imageUrl,
            bagModelId: model.id,
            options: { anses, details, color },
            fabric: analysis
              ? { logo: Boolean(analysis.logo), matiere: analysis.matiere, couleurs: analysis.couleurs }
              : undefined,
          }),
        });
        const body = await readJson(res);
        if (!res.ok) {
          if (body?.code === "guest_limit") setNeedsSignIn(true);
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
    [model, imageUrl, anses, details, selectedColor, analysis],
  );

  /* ----------------------------- Step 5 ------------------------------------ */

  /** Saves a guest's design and sends them to sign in; it's added to the cart on their return. */
  const stashAndSignIn = (data: PendingCreation) => {
    try {
      window.sessionStorage.setItem(PENDING_KEY, JSON.stringify(data));
    } catch {
      // Storage unavailable (private mode, quota): they'll simply redo the last step after signing in.
    }
    window.location.assign(SIGN_IN_TO_ADD);
  };

  /** Saves the creation on the account, then adds it to the cart. */
  const submitCreation = async (data: PendingCreation) => {
    if (!model) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const res = await fetch("/api/customizations", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          imageUrl: data.imageUrl,
          analysis: data.analysis,
          previewUrl: data.preview.url,
          bagModelId: model.id,
          options: { anses: data.anses, details: data.details },
        }),
      });
      const body = await readJson(res);
      if (res.status === 401) {
        // Session expired meanwhile: keep the design and sign in again.
        stashAndSignIn(data);
        return;
      }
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
        // Durable copy returned by the server when available (AI links expire).
        imageUrl: typeof body.previewUrl === "string" && body.previewUrl ? body.previewUrl : data.preview.url,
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

  const addToCart = async (previewOverride?: PreviewResult) => {
    const current = previewOverride ?? preview;
    if (!model || !imageUrl || !analysis || !current) return;
    const data: PendingCreation = { imageUrl, analysis, anses, details, preview: current };
    if (!signedIn) {
      stashAndSignIn(data);
      return;
    }
    await submitCreation(data);
  };

  // Back from signing in: restore the guest's design and add it to the cart.
  const resumed = useRef(false);
  useEffect(() => {
    if (resumed.current || !signedIn || typeof window === "undefined") return;
    if (new URLSearchParams(window.location.search).get("reprendre") !== "1") return;
    resumed.current = true;
    let pending: PendingCreation | null = null;
    try {
      const raw = window.sessionStorage.getItem(PENDING_KEY);
      pending = raw ? (JSON.parse(raw) as PendingCreation) : null;
      window.sessionStorage.removeItem(PENDING_KEY);
    } catch {
      pending = null;
    }
    if (!pending?.preview?.url || !pending.imageUrl || !pending.analysis) return;
    setImageUrl(pending.imageUrl);
    setAnalysis(pending.analysis);
    setAnses(pending.anses);
    setDetails(pending.details ?? []);
    setPreview(pending.preview);
    setStep(4);
    void submitCreation(pending);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signedIn]);

  /* ----------------------------- Rendu ------------------------------------ */

  let content: ReactNode;

  if (step === 0) {
    content = (
      <div>
        <div className="grid gap-8 lg:grid-cols-[1.4fr_1fr]">
          <div className="flex flex-col">
            <span className="mb-3 inline-flex w-fit items-center gap-2 rounded-full bg-lilas/30 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-lilas-deep">
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-lilas-deep" />
              Step 1 · Your garment
            </span>
            <StepHeading
              title="Drop your garment"
              intro="One clear photo of the garment you want to upcycle is all we need."
            />
            <div
              data-testid="drop-zone"
              data-tone="lilac"
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={onDrop}
              onClick={(e) => {
                // The whole drop zone opens the file picker (the label already does on its own).
                const target = e.target as HTMLElement;
                if (target.closest("label, input, button, a")) return;
                inputRef.current?.click();
              }}
              data-dragging={dragging ? "true" : undefined}
              style={{ borderStyle: "dashed" }}
              className={`group relative flex min-h-[20rem] flex-1 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-[1.75rem] border-2 border-dashed text-center transition-all duration-300 ${
                dragging
                  ? "scale-[1.01] border-lilas-deep bg-lilas/30 shadow-card"
                  : localPreview
                    ? "border-transparent bg-denim"
                    : "border-lilas-deep/50 bg-gradient-to-br from-white via-white to-lilas/25 hover:border-lilas-deep hover:shadow-card"
              }`}
            >
              {localPreview ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={localPreview}
                    alt="Your garment"
                    className="absolute inset-0 h-full w-full object-cover"
                    style={{ animation: reduced ? undefined : "fadeIn 0.4s ease both" }}
                  />
                  <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-3 bg-gradient-to-t from-black/75 via-black/40 to-transparent p-5 pt-16 text-left text-ivoire">
                    <div className="min-w-0">
                      <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-lilas">
                        <svg aria-hidden="true" viewBox="0 0 20 20" className="h-4 w-4" fill="currentColor">
                          <path d="M16.7 5.3a1 1 0 0 1 0 1.4l-7.5 7.5a1 1 0 0 1-1.4 0L3.3 9.7a1 1 0 1 1 1.4-1.4l3.8 3.8 6.8-6.8a1 1 0 0 1 1.4 0Z" />
                        </svg>
                        Photo ready
                      </p>
                      {file && (
                        <p className="mt-1 truncate text-sm text-ivoire/85">
                          {file.name} · {(file.size / (1024 * 1024)).toFixed(1)} MB
                        </p>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <label
                        htmlFor={inputId}
                        className="cursor-pointer rounded-full bg-white/15 px-4 py-2 text-xs font-semibold text-ivoire backdrop-blur transition hover:bg-white/25"
                      >
                        Change
                      </label>
                      <button
                        type="button"
                        onClick={resetPhoto}
                        className="rounded-full bg-white/15 px-4 py-2 text-xs font-semibold text-ivoire backdrop-blur transition hover:bg-white/25"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </>
              ) : (
                <div className="flex flex-col items-center gap-4 px-6 py-10">
                  <span
                    aria-hidden="true"
                    className={`flex h-20 w-20 items-center justify-center rounded-full bg-white text-lilas-deep shadow-card ring-8 ring-lilas/25 transition-transform duration-300 ${
                      dragging ? "-translate-y-1 scale-110" : "group-hover:-translate-y-1"
                    }`}
                  >
                    <svg viewBox="0 0 24 24" className="h-9 w-9" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M12 16V4m0 0-4.5 4.5M12 4l4.5 4.5" />
                      <path d="M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" />
                    </svg>
                  </span>
                  <label htmlFor={inputId} className="cursor-pointer">
                    <span className="block font-display text-2xl text-denim">
                      {dragging ? "Drop it right here" : "Drag & drop your photo here"}
                    </span>
                    <span className="mt-3 inline-flex items-center gap-2 rounded-full bg-denim px-5 py-2.5 text-sm font-semibold text-ivoire transition group-hover:bg-denim-light">
                      or click to browse
                    </span>
                  </label>
                  <div className="mt-2 flex flex-wrap justify-center gap-2 text-[11px] font-medium text-denim/60">
                    {["JPEG", "PNG", "WebP", "8 MB max"].map((t) => (
                      <span key={t} className="rounded-full border border-argent bg-white/80 px-2.5 py-1">
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              )}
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
          </div>

          <aside className="flex flex-col gap-6 rounded-[1.75rem] bg-denim p-6 text-ivoire sm:p-8">
            <div>
              <h3 className="font-display text-xl">Tips for a great photo</h3>
              <ul className="mt-4 space-y-3 text-sm text-ivoire/80">
                {[
                  ["☀", "Natural light, no flash"],
                  ["◻", "Garment laid flat, fully visible"],
                  ["✦", "Plain background, sharp focus"],
                  ["◎", "Show stains or holes honestly"],
                ].map(([icon, tip]) => (
                  <li key={tip} className="flex items-center gap-3">
                    <span aria-hidden="true" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/10 text-lilas">
                      {icon}
                    </span>
                    {tip}
                  </li>
                ))}
              </ul>
            </div>
            <div className="border-t border-white/10 pt-6">
              <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-lilas">What happens next</h3>
              <ol className="mt-4 space-y-4">
                {[
                  ["AI fabric check", "Material, colours and condition in seconds."],
                  ["Pick your finishes", "Handles, studs, lining, initials."],
                  ["See your bag", "A preview of your bag, made from your garment."],
                ].map(([title, text], i) => (
                  <li key={title} className="flex gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-lilas text-xs font-bold text-denim">
                      {i + 1}
                    </span>
                    <div>
                      <p className="text-sm font-semibold">{title}</p>
                      <p className="text-xs text-ivoire/65">{text}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
            <p className="mt-auto rounded-2xl bg-white/5 px-4 py-3 text-xs leading-relaxed text-ivoire/70">
              Logos are fine: we simply leave them off your bag. Fabrics printed all over with a brand monogram
              can&apos;t be used.
            </p>
          </aside>
        </div>

        <div className="mt-8 flex flex-col-reverse items-stretch gap-4 border-t border-argent/60 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-center gap-2 text-xs text-denim/60">
            <svg aria-hidden="true" viewBox="0 0 20 20" className="h-4 w-4" fill="currentColor">
              <path d="M10 2a4 4 0 0 0-4 4v2H5a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6a2 2 0 0 0-2-2h-1V6a4 4 0 0 0-4-4Zm2 6V6a2 2 0 1 0-4 0v2h4Z" />
            </svg>
            Your photo is only used to design your bag.
          </p>
          <Button onClick={analyze} disabled={!file} aria-label="Analyze my garment">
            Analyze my garment
          </Button>
        </div>
      </div>
    );
  } else if (step === 1) {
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
              <div className="flex flex-wrap gap-3">
                {needsSignIn && (
                  <Button href={`/connexion?next=${encodeURIComponent("/personnaliser")}&raison=creation`}>Sign in</Button>
                )}
                <Button variant="outline" onClick={resetPhoto}>
                  Try another photo
                </Button>
              </div>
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
                {analysis.adapte && analysis.logo && (
                  <div className="sm:col-span-2 rounded-2xl bg-lilas/25 px-4 py-3" role="note">
                    <dt className="text-xs font-semibold uppercase tracking-[0.14em] text-denim">Logo spotted</dt>
                    <dd className="mt-1 text-denim/80">
                      We noticed a logo or brand mark on your garment. We never reproduce brand logos: that part will be
                      left out and your bag is made from the rest of the fabric.
                    </dd>
                  </div>
                )}
              </dl>
            </Card>
          </div>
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
          title="Pick your finishes"
          intro="Every Lucky Factory bag shares the same signature shape. Choose your handles and the finishes that will make it unique."
        />
        {!model && <ErrorAlert>No bag model is available right now. Check back soon!</ErrorAlert>}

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
                {needsSignIn && (
                  <Button href={`/connexion?next=${encodeURIComponent("/personnaliser")}&raison=creation`}>Sign in</Button>
                )}
                {!needsSignIn && (
                  <Button variant="outline" onClick={() => runPreview({ advance: true })}>
                    Try again
                  </Button>
                )}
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
              <p className="text-sm text-denim">
                Your bag has been added to the cart and saved in{" "}
                <a href="/profil/creations" className="font-semibold underline underline-offset-4">My creations</a>. Our
                workshop reviews it once you&apos;ve ordered.
              </p>
              <Button href="/panier">View my cart</Button>
            </>
          ) : (
            <>
              <Button variant="ghost" onClick={() => setStep(3)}>
                Back to preview
              </Button>
              <Button onClick={() => addToCart()} disabled={submitting || !model || !preview || !analysis}>
                {signedIn ? "Add to cart" : "Sign in & add to cart"}
              </Button>
              {!signedIn && (
                <p className="w-full text-right text-xs text-denim/60">
                  You&apos;ll sign in or create a free account; your design is kept and added to your cart right after.
                </p>
              )}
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
        // text-denim explicite : cette coquille garde sa propre surface
        // claire (ivoire opaque) sur un site désormais sombre par défaut ;
        // sans ça, tout texte interne qui ne fixe pas sa propre couleur
        // hérite de l'ivoire ambiant du body et devient illisible ici
        // (ex : le prix du modèle, les pills "Handles" non cochées).
        className="rounded-[2rem] border border-argent/60 bg-[#FBF8F3] p-6 text-denim shadow-card sm:p-10"
        style={reduced ? undefined : { animation: "lf-wizard-in 0.5s cubic-bezier(0.22, 1, 0.36, 1) both" }}
      >
        {content}
      </div>
    </section>
  );
}

export default CustomizeWizard;
