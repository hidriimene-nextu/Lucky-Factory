import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/**
 * Locks the "dark chrome Y2K" token/utility additions in
 * packages/ui/src/styles.css (step 1/N of the visual refresh): a dark body
 * background replacing the current ivoire one, a `.glass` utility, and a
 * reusable ambient glow utility for the fixed background halos. Existing
 * tokens (denim, poudre, ivoire, argent, lilas, ink, text-chrome,
 * surface-chrome) must stay untouched.
 */
const stylesPath = fileURLToPath(new URL("../../../../packages/ui/src/styles.css", import.meta.url));

function readStyles(): string {
  return readFileSync(stylesPath, "utf-8");
}

describe("packages/ui/src/styles.css — dark Y2K tokens", () => {
  it("keeps every pre-existing color token", () => {
    const css = readStyles();
    for (const token of [
      "--color-denim:",
      "--color-poudre:",
      "--color-ivoire:",
      "--color-argent:",
      "--color-lilas:",
      "--color-denim-light:",
      "--color-lilas-deep:",
      "--color-ink:",
    ]) {
      expect(css, `missing token ${token}`).toContain(token);
    }
  });

  it("keeps the existing .text-chrome and .surface-chrome utilities", () => {
    const css = readStyles();
    expect(css).toMatch(/\.text-chrome\s*\{/);
    expect(css).toMatch(/\.surface-chrome\s*\{/);
  });

  it("adds a new dark background token used by the body", () => {
    const css = readStyles();
    expect(css).toMatch(/--color-[a-z-]+:\s*#0[0-9a-fA-F]{5};/);
  });

  it("makes the dark theme the sitewide default on <body> (not an opt-in scoped to a few pages)", () => {
    // Le site entier doit être sombre par défaut : <body> porte directement
    // le fond --color-nuit et le texte --color-ivoire, sans passer par une
    // classe à reposer page par page. Historique : la version précédente de
    // ce test imposait l'inverse (body clair, .theme-dark en opt-in), ce qui
    // correspondait à une demande antérieure ("juste quelques pages en
    // sombre"). La demande a depuis changé : tout le site doit être sombre,
    // donc <body> est la source de vérité unique.
    const css = readStyles();
    const bodyBlock = css.match(/body\s*\{[^}]*\}/)?.[0] ?? "";
    expect(bodyBlock).not.toBe("");
    expect(bodyBlock).toMatch(/background-color:\s*var\(--color-nuit\)/);
    expect(bodyBlock).toMatch(/color:\s*var\(--color-ivoire\)/);
  });

  it("keeps .theme-dark around for backward compatibility (dark background + light text)", () => {
    // La classe n'a plus besoin d'être reposée container par container
    // puisque <body> est sombre par défaut, mais on la garde pour les usages
    // existants qui la référencent encore.
    const css = readStyles();
    const block = css.match(/\.theme-dark\s*\{[^}]*\}/)?.[0] ?? "";
    expect(block, ".theme-dark rule not found").not.toBe("");
    expect(block).toMatch(/background-color:\s*var\(--color-nuit\)/);
    expect(block).toMatch(/color:\s*var\(--color-ivoire\)/);
  });

  it("adds a reusable .glass utility (translucent surface + blur + thin border)", () => {
    const css = readStyles();
    const glassBlock = css.match(/\.glass\s*\{[^}]*\}/)?.[0] ?? "";
    expect(glassBlock, ".glass rule not found").not.toBe("");
    expect(glassBlock).toMatch(/backdrop-filter:\s*blur\(/);
    expect(glassBlock).toMatch(/border:\s*1px solid/);
    expect(glassBlock).toMatch(/border-radius:/);
  });

  it("adds a reusable .ambient-glow utility for the fixed background halos", () => {
    const css = readStyles();
    expect(css).toMatch(/\.ambient-glow\s*\{[^}]*position:\s*fixed/);
    expect(css).toMatch(/\.ambient-glow[^{]*\{[^}]*pointer-events:\s*none/);
    expect(css).toMatch(/filter:\s*blur\(/);
    expect(css).toMatch(/animation:/);
  });
});
