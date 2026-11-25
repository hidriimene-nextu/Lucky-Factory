import type { HTMLAttributes } from "react";
import { cx } from "./cx";

export type StepsProps = HTMLAttributes<HTMLOListElement> & {
  steps: string[];
  /** Index (base 0) de l'étape en cours. */
  current: number;
};

export function Steps({ steps, current, className, ...rest }: StepsProps) {
  return (
    <ol {...rest} className={cx("flex items-center gap-2 font-body text-xs sm:gap-4", className)}>
      {steps.map((step, i) => {
        const isCurrent = i === current;
        const state = i < current ? "done" : isCurrent ? "current" : "todo";
        return (
          <li
            key={`${i}-${step}`}
            aria-current={isCurrent ? "step" : undefined}
            data-state={state}
            className={cx(
              "flex items-center gap-2 uppercase tracking-[0.14em] transition-colors duration-300",
              state === "todo" ? "text-ivoire/35" : "text-ivoire",
              isCurrent && "font-semibold",
            )}
          >
            <span
              className={cx(
                "inline-flex h-7 w-7 items-center justify-center rounded-full border text-[11px] transition-all duration-300",
                state === "done" && "border-lilas-deep bg-lilas-deep text-ivoire",
                isCurrent && "border-lilas-deep bg-lilas text-denim shadow-soft",
                state === "todo" && "border-ivoire/20 bg-transparent",
              )}
            >
              {state === "done" ? <span aria-hidden="true">✓</span> : i + 1}
            </span>
            <span>{step}</span>
            {i < steps.length - 1 && <span aria-hidden="true" className="ml-1 h-px w-6 bg-ivoire/15 sm:w-10" />}
          </li>
        );
      })}
    </ol>
  );
}
