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
/* Constantes et libellés                                                     */
/* -------------------------------------------------------------------------- */

/** Libellés des étapes du parcours. */
export const WIZARD_STEPS = ["Photo", "Analyse", "Modèle", "Aperçu", "Récapitulatif"] as const;

/** Types de fichiers acceptés pour la photo. */
const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

/** Taille maximale de la photo (8 Mo, comme côté serveur). */
const MAX_BYTES = 8 * 1024 * 1024;

/** Libellés français des détails de personnalisation. */
const DETAIL_LABELS: Record<string, string> = {
  "doublure-satin": "Doublure en satin",
  clous: "Clous décoratifs",
  "broderie-initiales": "Broderie de vos initiales",
  "chaine-argent": "Chaîne argentée",
  "poche-interieure": "Poche intérieure",
};

/** Libellés français des types d'anses. */
const HANDLE_LABELS: Record<string, string> = {
  courte: "Anses courtes",
  longue: "Anses longues",
  bandouliere: "Bandoulière",
  chaine: "Chaîne",
  chainette: "Chaînette",
};

/** Libellés français de l'état du tissu. */
const ETAT_LABELS: Record<FabricAnalysis["etat"], string> = {
  excellent: "Excellent état",
  bon: "Bon état",
  use: "Usé",
  abime: "Abîmé",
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
/* Utilitaires réseau                                                          */
/* -------------------------------------------------------------------------- */

/** Lit le corps JSON d'une réponse sans lever d'exception. */
async function readJson(res: Response): Promise<Record<string, unknown> | null> {
  try {
    return (await res.json()) as Record<string, unknown>;
  } catch {
    return null;
  }
}

/** Message d'erreur lisible pour une réponse en échec. */
function errorMessage(body: Record<string, unknown> | null, fallback: string): string {
  return body && typeof body.error === "string" && body.error.length > 0 ? body.error : fallback;
}

const NETWORK_ERROR = "Impossible de joindre le serveur. Vérifiez votre connexion puis réessayez.";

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
    // Illustration décorative : texte alternatif vide.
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
  /** Modèles de sacs disponibles. */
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

  // Étape 1 : photo.
  const [file, setFile] = useState<File | null>(null);
  const [localPreview, setLocalPreview] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  // Étape 2 : analyse.
  const [analyzing, setAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState<FabricAnalysis | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [analysisError, setAnalysisError] = useState<string | null>(null);

  // Étape 3 : modèle.
  const [modelId, setModelId] = useState<string | null>(models[0]?.id ?? null);
  const [anses, setAnses] = useState<string>(models[0]?.handleOptions[0] ?? "");
  const [details, setDetails] = useState<string[]>([]);

  // Étape 4 : aperçu.
  const [previewing, setPreviewing] = useState(false);
  const [preview, setPreview] = useState<PreviewResult | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);

  // AI Studio (screen 05) : couleur choisie, historique des aperçus générés.
  const [selectedColor, setSelectedColor] = useState<PreviewColor>(PREVIEW_COLORS[0]);
  const [previewHistory, setPreviewHistory] = useState<PreviewResult[]>([]);
  const [carouselIndex, setCarouselIndex] = useState(0);

  // Étape 5 : récapitulatif.
  const [submitting, setSubmitting] = useState(false);
  const [created, setCreated] = useState<CreatedCustomization | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const model = models.find((m) => m.id === modelId) ?? null;

  // Libère l'URL locale de prévisualisation.
  useEffect(() => {
    return () => {
      if (localPreview && typeof URL !== "undefined" && typeof URL.revokeObjectURL === "function") {
        URL.revokeObjectURL(localPreview);
      }
    };
  }, [localPreview]);

  /* ----------------------------- Étape 1 ---------------------------------- */

  const acceptFile = useCallback((f: File | null | undefined) => {
    setAnalysisError(null);
    if (!f) return;
    if (!(ACCEPTED_TYPES as readonly string[]).includes(f.type)) {
      setFile(null);
      setLocalPreview(null);
      setFileError("Format non pris en charge : choisissez une image JPEG, PNG ou WebP.");
      return;
    }
    if (f.size > MAX_BYTES) {
      setFile(null);
      setLocalPreview(null);
      setFileError("Image trop volumineuse : la taille maximale est de 8 Mo.");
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

  /* ----------------------------- Étape 2 ---------------------------------- */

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
        setAnalysisError(errorMessage(body, "L'analyse de votre photo a échoué. Veuillez réessayer."));
        return;
      }
      const result = body?.analysis as FabricAnalysis | undefined;
      const url = body?.imageUrl;
      if (!result || typeof url !== "string") {
        setAnalysisError("Réponse inattendue du serveur. Veuillez réessayer.");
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

  /* ----------------------------- Étape 3 ---------------------------------- */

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

  /* ----------------------------- Étape 4 ---------------------------------- */

  /**
   * Déclenche POST /api/preview. Utilisée à la fois par l'ancienne étape
   * « Modèle → Aperçu » (avec `advance: true`) et par l'écran AI Studio
   * (régénération manuelle ou automatique après analyse), qui accumule
   * les versions générées dans `previewHistory` pour le carrousel.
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
          setPreviewError(errorMessage(body, "La génération de l'aperçu a échoué. Veuillez réessayer."));
          return null;
        }
        if (!body || typeof body.url !== "string" || typeof body.price !== "number") {
          setPreviewError("Réponse inattendue du serveur. Veuillez réessayer.");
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

  /* ----------------------------- Étape 5 ---------------------------------- */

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
        setSubmitError(errorMessage(body, "Votre demande n'a pas pu être enregistrée. Veuillez réessayer."));
        return;
      }
      if (!body || typeof body.id !== "string" || typeof body.price !== "number") {
        setSubmitError("Réponse inattendue du serveur. Veuillez réessayer.");
        return;
      }
      const name = typeof body.name === "string" ? body.name : `Sac personnalisé – ${model.name}`;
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

  /** Génère un aperçu si besoin, puis l'ajoute au panier (bouton « Save design »). */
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
              aria-label="Photo de votre vêtement"
              className="sr-only"
            />
          </div>
          {fileError && <ErrorAlert>{fileError}</ErrorAlert>}
          <div className="mt-8 flex justify-end">
            <Button onClick={analyze} disabled={!file} aria-label="Analyser mon vêtement">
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
          title="Analyse du tissu"
          intro="Notre intelligence artificielle étudie la matière, l'état et les couleurs de votre vêtement."
        />
        {analyzing && <PendingStatus label="Analyse de votre tissu…" spin={!reduced} />}
        {analysisError && (
          <ErrorAlert
            action={
              <Button variant="outline" onClick={resetPhoto}>
                Essayer une autre photo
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
              <img src={localPreview} alt="Votre vêtement" className="h-48 w-48 rounded-2xl object-cover shadow-card" />
            )}
            <Card>
              <dl className="grid gap-4 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-xs uppercase tracking-[0.14em] text-denim/60">Matière</dt>
                  <dd className="mt-1 font-display text-lg">{MATERIAL_LABELS[analysis.matiere] ?? analysis.matiere}</dd>
                </div>
                <div>
                  <dt className="text-xs uppercase tracking-[0.14em] text-denim/60">État</dt>
                  <dd className="mt-1 font-display text-lg">{ETAT_LABELS[analysis.etat] ?? analysis.etat}</dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-xs uppercase tracking-[0.14em] text-denim/60">Couleurs</dt>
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
                    <dt className="text-xs uppercase tracking-[0.14em] text-denim/60">Notre avis</dt>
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
                Essayer une autre photo
              </Button>
            }
          >
            Ce tissu ne convient malheureusement pas à la confection d&apos;un sac. {analysis.raison}
          </ErrorAlert>
        )}
        {!analyzing && (
          <div className="mt-8 flex flex-wrap justify-between gap-3">
            <Button variant="ghost" onClick={resetPhoto}>
              Changer de photo
            </Button>
            {analysis?.adapte && (
              <Button onClick={() => setStep(2)} disabled={!imageUrl}>
                Continuer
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
          title="Choisissez votre modèle"
          intro="Sélectionnez la forme de votre futur sac, ses anses et les finitions qui le rendront unique."
        />
        {models.length === 0 ? (
          <ErrorAlert>Aucun modèle n&apos;est disponible pour le moment. Revenez bientôt !</ErrorAlert>
        ) : (
          <fieldset>
            <legend className="mb-3 text-xs uppercase tracking-[0.14em] text-denim/60">Modèle</legend>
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
                      <span className="mt-auto text-sm font-medium">à partir de {formatPrice(m.basePrice)}</span>
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>
        )}

        {model && (
          <fieldset className="mt-8">
            <legend className="mb-3 text-xs uppercase tracking-[0.14em] text-denim/60">Anses</legend>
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
          <legend className="mb-3 text-xs uppercase tracking-[0.14em] text-denim/60">Détails</legend>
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
            Estimation : <strong className="text-denim">{formatPrice(estimate)}</strong> (prix définitif calculé à
            l&apos;aperçu)
          </p>
        )}

        <div className="mt-8 flex flex-wrap justify-between gap-3">
          <Button variant="ghost" onClick={() => setStep(1)}>
            Retour à l&apos;analyse
          </Button>
          <Button onClick={() => runPreview({ advance: true })} disabled={!model || !anses || !imageUrl}>
            Voir l&apos;aperçu
          </Button>
        </div>
      </div>
    );
  } else if (step === 3) {
    content = (
      <div>
        <StepHeading
          title="Votre aperçu"
          intro="Voici à quoi pourrait ressembler votre sac. Ajustez vos choix ou validez pour continuer."
        />
        {previewing && <PendingStatus label="Création de votre aperçu…" spin={!reduced} />}
        {previewError && (
          <ErrorAlert
            action={
              <div className="flex flex-wrap gap-3">
                <Button variant="outline" onClick={() => runPreview({ advance: true })}>
                  Réessayer
                </Button>
                <Button variant="ghost" onClick={() => setStep(2)}>
                  Modifier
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
                alt={`Aperçu de votre sac ${model.name}`}
                className="aspect-square w-full rounded-3xl object-cover shadow-card"
              />
              <div>
                <Badge kind="upcycle">Pièce unique</Badge>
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
                Modifier
              </Button>
              <Button onClick={() => setStep(4)}>Valider</Button>
            </div>
          </>
        )}
      </div>
    );
  } else {
    content = (
      <div>
        <StepHeading
          title="Récapitulatif"
          intro="Vérifiez votre création avant de l'ajouter au panier. Notre atelier la confectionnera à la main."
        />
        {model && preview && analysis ? (
          <Card className="grid gap-6 md:grid-cols-[10rem_1fr]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={preview.url} alt="" aria-hidden="true" className="h-40 w-40 rounded-2xl object-cover" />
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs uppercase tracking-[0.14em] text-denim/60">Modèle</dt>
                <dd className="mt-1 font-display text-lg">{model.name}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-[0.14em] text-denim/60">Tissu</dt>
                <dd className="mt-1">
                  {MATERIAL_LABELS[analysis.matiere] ?? analysis.matiere} · {ETAT_LABELS[analysis.etat]}
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-[0.14em] text-denim/60">Anses</dt>
                <dd className="mt-1">{handleLabel(anses)}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-[0.14em] text-denim/60">Détails</dt>
                <dd className="mt-1">{details.length > 0 ? details.map(detailLabel).join(", ") : "Aucun"}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs uppercase tracking-[0.14em] text-denim/60">Prix</dt>
                <dd className="mt-1 font-display text-2xl">{formatPrice(created?.price ?? preview.price)}</dd>
              </div>
            </dl>
          </Card>
        ) : (
          <ErrorAlert>Votre création est incomplète. Revenez à l&apos;étape précédente.</ErrorAlert>
        )}
        {submitting && (
          <p role="status" className="mt-4 text-sm text-denim/70">
            Enregistrement de votre demande…
          </p>
        )}
        {submitError && <ErrorAlert>{submitError}</ErrorAlert>}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
          {created ? (
            <>
              <p className="text-sm text-denim">Votre sac a bien été ajouté au panier.</p>
              <Button href="/panier">Voir mon panier</Button>
            </>
          ) : (
            <>
              <Button variant="ghost" onClick={() => setStep(3)}>
                Retour à l&apos;aperçu
              </Button>
              <Button onClick={() => addToCart()} disabled={submitting || !model || !preview || !analysis}>
                Ajouter au panier
              </Button>
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <section aria-label="Personnalisation de votre sac" className="mx-auto w-full max-w-4xl">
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
