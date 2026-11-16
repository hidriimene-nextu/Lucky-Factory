import { forwardRef, type HTMLAttributes } from "react";
import { cx } from "./cx";

export type CardProps = HTMLAttributes<HTMLDivElement> & {
  /** Carte cliquable : focusable au clavier et effet de survol. */
  interactive?: boolean;
};

export const Card = forwardRef<HTMLDivElement, CardProps>(function Card(
  { interactive = false, className, children, ...rest },
  ref,
) {
  return (
    <div
      tabIndex={interactive ? 0 : undefined}
      {...rest}
      ref={ref}
      data-interactive={interactive ? "true" : undefined}
      className={cx(
        "rounded-3xl border border-argent/70 bg-white/80 p-5 shadow-soft backdrop-blur-sm",
        interactive &&
          "cursor-pointer transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-card hover:border-lilas " +
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lilas-deep focus-visible:ring-offset-2 focus-visible:ring-offset-ivoire",
        className,
      )}
    >
      {children}
    </div>
  );
});
