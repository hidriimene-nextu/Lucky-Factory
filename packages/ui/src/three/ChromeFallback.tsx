/**
 * Visuel statique de repli (sans WebGL, animations réduites ou petit écran) :
 * étoile, cœur et fleur dessinés en SVG avec des dégradés chromés
 * argent / blanc / reflet lilas.
 */
import React, { useId } from "react";

export interface ChromeFallbackProps {
  className?: string;
  /** Libellé accessible ; par défaut en français. */
  label?: string;
}

const DEFAULT_LABEL = "Objets chromés flottants : une étoile, un cœur et une fleur";

/** Chemin d'une étoile à 4 branches aux côtés concaves. */
function starPath(cx: number, cy: number, r: number, inner: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 4; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 2;
    const m = a + Math.PI / 4;
    const tip = `${(cx + Math.cos(a) * r).toFixed(1)} ${(cy + Math.sin(a) * r).toFixed(1)}`;
    const ctrl = `${(cx + Math.cos(m) * inner).toFixed(1)} ${(cy + Math.sin(m) * inner).toFixed(1)}`;
    pts.push(i === 0 ? `M${tip}` : `${tip}`);
    pts.push(`Q${ctrl}`);
  }
  const first = `${cx.toFixed(1)} ${(cy - r).toFixed(1)}`;
  return `${pts.join(" ")} ${first}Z`;
}

/** Chemin d'une fleur à pétales arrondis. */
function flowerPath(cx: number, cy: number, r: number, petals = 5): string {
  const step = (Math.PI * 2) / petals;
  const core = r * 0.3;
  const reach = r * 1.15;
  const spread = step * 0.62;
  const p = (a: number, d: number) => `${(cx + Math.cos(a) * d).toFixed(1)} ${(cy + Math.sin(a) * d).toFixed(1)}`;
  let d = `M${p(-Math.PI / 2 - step / 2, core)}`;
  for (let i = 0; i < petals; i++) {
    const c = -Math.PI / 2 + i * step;
    d += ` C${p(c - spread, reach)} ${p(c + spread, reach)} ${p(c + step / 2, core)}`;
  }
  return `${d}Z`;
}

export function ChromeFallback({ className, label = DEFAULT_LABEL }: ChromeFallbackProps): React.JSX.Element {
  // Identifiants uniques pour éviter les collisions si plusieurs instances.
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const chrome = `lf-chrome-${uid}`;
  const sheen = `lf-sheen-${uid}`;
  const glow = `lf-glow-${uid}`;

  return (
    <svg
      className={className}
      role="img"
      aria-label={label}
      viewBox="0 0 400 260"
      width="100%"
      height="100%"
      preserveAspectRatio="xMidYMid meet"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        {/* Dégradé chromé principal : argent, blanc éclatant, lilas. */}
        <linearGradient id={chrome} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="28%" stopColor="#D9D9DD" />
          <stop offset="50%" stopColor="#F7F7FA" />
          <stop offset="72%" stopColor="#C6B5E5" />
          <stop offset="100%" stopColor="#9EA3AE" />
        </linearGradient>
        {/* Reflet nacré superposé. */}
        <linearGradient id={sheen} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.9" />
          <stop offset="45%" stopColor="#FFFFFF" stopOpacity="0" />
          <stop offset="100%" stopColor="#C8D6EA" stopOpacity="0.35" />
        </linearGradient>
        <radialGradient id={glow} cx="0.35" cy="0.3" r="0.6">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Étoile scintillante */}
      <g>
        <path d={starPath(110, 110, 80, 22)} fill={`url(#${chrome})`} stroke="#B9BCC6" strokeWidth="1" />
        <path d={starPath(110, 110, 80, 22)} fill={`url(#${sheen})`} />
      </g>

      {/* Cœur */}
      <g transform="translate(250 60)">
        <path
          d="M50 95 C35 80 0 60 0 32 C0 12 15 0 30 0 C40 0 48 6 50 16 C52 6 60 0 70 0 C85 0 100 12 100 32 C100 60 65 80 50 95Z"
          fill={`url(#${chrome})`}
          stroke="#B9BCC6"
          strokeWidth="1"
        />
        <ellipse cx="30" cy="25" rx="16" ry="9" fill={`url(#${glow})`} />
      </g>

      {/* Fleur ballon */}
      <g>
        <path d={flowerPath(220, 200, 48)} fill={`url(#${chrome})`} stroke="#B9BCC6" strokeWidth="1" />
        <path d={flowerPath(220, 200, 48)} fill={`url(#${sheen})`} />
        <circle cx="220" cy="200" r="11" fill={`url(#${glow})`} />
      </g>
    </svg>
  );
}

export default ChromeFallback;
