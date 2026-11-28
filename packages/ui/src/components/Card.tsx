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
        // text-denim explicite : la carte garde sa propre surface claire
        // partout sur le site désormais sombre par défaut, donc son texte
        // ne doit jamais hériter de la couleur ivoire ambiante du body.
        // Surface OPAQUE (ivoire clair) : une surface blanche translucide
        // posée sur le fond sombre donnait un gris terne.
        "rounded-3xl border border-argent/70 bg-[#FBF8F3] p-5 text-denim shadow-card",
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
