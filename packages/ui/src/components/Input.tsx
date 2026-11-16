import { forwardRef, useId, type InputHTMLAttributes } from "react";
import { cx } from "./cx";

export type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  /** Message d'erreur : active aria-invalid et aria-describedby. */
  error?: string;
};

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, error, id, className, "aria-describedby": describedBy, ...rest },
  ref,
) {
  // Identifiant stable généré si aucun id n'est fourni.
  const autoId = useId();
  const inputId = id ?? autoId;
  const errorId = `${inputId}-error`;
  const describedByIds = cx(describedBy, error && errorId) || undefined;

  return (
    <div className="flex flex-col gap-1.5 font-body">
      <label htmlFor={inputId} className="text-xs font-medium uppercase tracking-[0.14em] text-denim/80">
        {label}
      </label>
      <input
        {...rest}
        ref={ref}
        id={inputId}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedByIds}
        className={cx(
          "h-12 rounded-full border bg-white/80 px-5 text-sm text-denim placeholder:text-denim/40 shadow-soft",
          "transition-all duration-200 ease-out",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lilas-deep focus-visible:border-lilas-deep",
          error ? "border-red-500" : "border-argent hover:border-lilas",
          className,
        )}
      />
      {error && (
        <p id={errorId} className="px-5 text-xs text-red-600">
          {error}
        </p>
      )}
    </div>
  );
});
