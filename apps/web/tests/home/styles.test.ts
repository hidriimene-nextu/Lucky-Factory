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

  it("switches the body to the new dark background and a light text color", () => {
    const css = readStyles();
    const bodyBlock = css.match(/body\s*\{[^}]*\}/)?.[0] ?? "";
    expect(bodyBlock).not.toBe("");
    expect(bodyBlock).toMatch(/background-color:\s*var\(--color-[a-z-]+\)/);
    // La couleur de FOND ne doit plus être l'ivoire clair d'origine (seule la
    // ligne background-color est concernée ici ; le texte, lui, doit au
    // contraire devenir ivoire — vérifié par l'assertion suivante).
    expect(bodyBlock).not.toMatch(/background-color:\s*var\(--color-ivoire\)/);
    expect(bodyBlock).toMatch(/color:\s*var\(--color-ivoire\)/);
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
