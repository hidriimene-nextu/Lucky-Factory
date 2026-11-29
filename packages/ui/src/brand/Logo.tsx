import { cx } from "../components/cx";

export type LogoSize = "sm" | "md" | "lg" | "xl";
export type LogoTone = "denim" | "ivoire";

export interface LogoProps {
  /** Visual size of the logo. */
  size?: LogoSize;
  /**
   * Kept for API compatibility. The official logo is a chrome (silver)
   * artwork that reads on both dark and light surfaces, so it no longer
   * changes colour.
   */
  tone?: LogoTone;
  className?: string;
}

/** Public path of the official chrome logo (transparent background). */
export const LOGO_SRC = "/brand/logo.webp";

const SIZES: Record<LogoSize, string> = {
  sm: "h-8",
  md: "h-7.5 sm:h-9.5 md:h-10.5",
  lg: "h-16",
  xl: "h-28",
};

/** Lucky Factory logo: official chrome wordmark "Lucky ✦ FACTORY" with its orbit. */
export function Logo({ size = "md", tone = "ivoire", className }: LogoProps) {
  return (
    <span
      role="img"
      aria-label="Lucky Factory"
      data-size={size}
      data-tone={tone}
      className={cx("inline-flex select-none items-center leading-none", className)}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={LOGO_SRC}
        alt=""
        aria-hidden="true"
        width={1107}
        height={406}
        draggable={false}
        className={cx("w-auto", SIZES[size])}
        style={{ filter: "drop-shadow(0 2px 6px rgba(0,0,0,.35))" }}
      />
    </span>
  );
}
