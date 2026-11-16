import { cx } from "../components/cx";

export type LogoSize = "sm" | "md" | "lg" | "xl";
export type LogoTone = "denim" | "ivoire";

export interface LogoProps {
  /** Visual size of the wordmark. */
  size?: LogoSize;
  /** Colour of the wordmark (denim on light surfaces, ivory on denim). */
  tone?: LogoTone;
  className?: string;
}

const SIZES: Record<LogoSize, { word: string; sub: string; star: string }> = {
  sm: { word: "text-[22px]", sub: "text-[6px] tracking-[0.42em]", star: "h-2.5 w-2.5" },
  md: { word: "text-[28px]", sub: "text-[7px] tracking-[0.45em]", star: "h-3 w-3" },
  lg: { word: "text-[44px]", sub: "text-[10px] tracking-[0.48em]", star: "h-5 w-5" },
  xl: { word: "text-[72px]", sub: "text-[15px] tracking-[0.5em]", star: "h-8 w-8" },
};

/** Lucky Factory wordmark: heavy italic "Lucky", four-point star, spaced "FACTORY". */
export function Logo({ size = "md", tone = "denim", className }: LogoProps) {
  const s = SIZES[size];
  return (
    <span
      role="img"
      aria-label="Lucky Factory"
      data-size={size}
      className={cx(
        "inline-flex select-none flex-col items-start leading-none",
        tone === "ivoire" ? "text-ivoire" : "text-denim",
        className,
      )}
    >
      <span className="relative inline-flex items-start pr-[0.5em]">
        <span className={cx("font-display font-black italic leading-[0.85] tracking-[-0.06em]", s.word)}>
          Lucky
        </span>
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="currentColor"
          className={cx("absolute right-0 top-[18%]", s.star)}
        >
          <path d="M12 0c.7 6.6 4.7 10.9 12 12-7.3 1.1-11.3 5.4-12 12-.7-6.6-4.7-10.9-12-12 7.3-1.1 11.3-5.4 12-12Z" />
        </svg>
      </span>
      <span className={cx("mt-[0.35em] pl-[0.9em] font-body font-bold italic uppercase leading-none", s.sub)}>
        FACTORY
      </span>
    </span>
  );
}
