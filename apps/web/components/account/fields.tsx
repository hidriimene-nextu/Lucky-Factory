"use client";

import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from "react";
import { cx } from "@lf/ui/components/cx";

const CONTROL =
  "h-12 w-full rounded-2xl border border-ivoire/15 bg-nuit/50 px-4 text-sm text-ivoire placeholder:text-ivoire/35 transition-colors focus:border-lilas focus:outline-none focus:ring-2 focus:ring-lilas/40 disabled:opacity-60";

/** Champ texte sur fond sombre (espace client). */
export function Field({ label, hint, className, ...rest }: InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string }) {
  const id = useId();
  return (
    <div className={cx("flex flex-col gap-1.5", className)}>
      <label htmlFor={id} className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ivoire/60">
        {label}
      </label>
      <input id={id} {...rest} className={CONTROL} aria-describedby={hint ? `${id}-hint` : undefined} />
      {hint && (
        <p id={`${id}-hint`} className="text-xs text-ivoire/45">
          {hint}
        </p>
      )}
    </div>
  );
}

/** Liste déroulante sur fond sombre. */
export function SelectField({ label, className, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement> & { label: string; children: ReactNode }) {
  const id = useId();
  return (
    <div className={cx("flex flex-col gap-1.5", className)}>
      <label htmlFor={id} className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ivoire/60">
        {label}
      </label>
      <select id={id} {...rest} className={cx(CONTROL, "appearance-none")}>
        {children}
      </select>
    </div>
  );
}

/** Interrupteur (case à cocher stylée). */
export function Toggle({ label, description, checked, onChange }: { label: string; description?: string; checked: boolean; onChange: (v: boolean) => void }) {
  const id = useId();
  return (
    <div className="flex items-start justify-between gap-4">
      <label htmlFor={id} className="flex flex-col">
        <span className="text-sm font-medium">{label}</span>
        {description && <span className="text-xs text-ivoire/55">{description}</span>}
      </label>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cx(
          "relative h-7 w-12 shrink-0 rounded-full transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-lilas",
          checked ? "bg-lilas" : "bg-ivoire/20",
        )}
      >
        <span className={cx("absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all", checked ? "left-6" : "left-1")} />
      </button>
    </div>
  );
}

/** Bouton principal (ivoire) sur fond sombre. */
export function SubmitButton({ children, loading, variant = "primary", ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement> & { loading?: boolean; variant?: "primary" | "ghost" | "danger" }) {
  return (
    <button
      type="submit"
      {...rest}
      disabled={loading || rest.disabled}
      className={cx(
        "inline-flex h-11 items-center justify-center gap-2 rounded-full px-6 text-sm font-semibold transition-all disabled:cursor-not-allowed disabled:opacity-60",
        variant === "primary" && "bg-ivoire text-denim hover:bg-white",
        variant === "ghost" && "border border-ivoire/25 text-ivoire hover:bg-ivoire/10",
        variant === "danger" && "bg-red-500/90 text-white hover:bg-red-500",
        rest.className,
      )}
    >
      {loading && <span aria-hidden="true" className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />}
      {children}
    </button>
  );
}

/** Message de retour (succès / erreur) annoncé aux lecteurs d'écran. */
export function FormMessage({ kind, children }: { kind: "success" | "error"; children: ReactNode }) {
  return (
    <p
      role={kind === "error" ? "alert" : "status"}
      className={cx(
        "rounded-2xl px-4 py-3 text-sm",
        kind === "error" ? "bg-red-500/15 text-red-200" : "bg-emerald-500/15 text-emerald-200",
      )}
    >
      {children}
    </p>
  );
}
