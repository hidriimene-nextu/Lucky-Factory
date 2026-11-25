import { describe, it, expect } from "vitest";
import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import * as tokens from "@lf/ui/tokens";

const cssPath = fileURLToPath(new URL("../../src/styles.css", import.meta.url));
const css = existsSync(cssPath) ? readFileSync(cssPath, "utf8") : "";
const colors = (tokens as any).colors ?? {};
const lc = (s: string) => s.toLowerCase();

function themeBlock(src: string): string {
  const start = src.search(/@theme\b[^{]*\{/);
  if (start < 0) return "";
  let i = src.indexOf("{", start);
  let depth = 0;
  for (let j = i; j < src.length; j++) {
    if (src[j] === "{") depth++;
    else if (src[j] === "}" && --depth === 0) return src.slice(i + 1, j);
  }
  return "";
}

function cssVar(block: string, name: string): string | undefined {
  const m = block.match(new RegExp(`--${name}\\s*:\\s*([^;]+);`));
  return m?.[1].trim();
}

function bodyRules(src: string): string {
  const out: string[] = [];
  const re = /(^|[\s,}])body\b[^{]*\{([^}]*)\}/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(src))) out.push(m[2]);
  return out.join(";");
}

describe("styles.css", () => {
  it("contains an @theme block", () => {
    expect(themeBlock(css).length).toBeGreaterThan(0);
  });

  for (const name of ["denim", "poudre", "ivoire", "argent", "lilas"]) {
    it(`--color-${name} in @theme equals tokens colors.${name}`, () => {
      const v = cssVar(themeBlock(css), `color-${name}`);
      expect(v).toBeDefined();
      expect(typeof colors[name]).toBe("string");
      expect(lc(v!)).toBe(lc(colors[name]));
    });
  }

  it("defines --font-display in @theme", () => {
    expect(cssVar(themeBlock(css), "font-display")).toBeTruthy();
  });

  it("defines --font-body in @theme", () => {
    expect(cssVar(themeBlock(css), "font-body")).toBeTruthy();
  });

  it("loads Space Grotesk (@import or @font-face)", () => {
    const imp = /@import\s+(url\()?["']?[^;]*Space\+?\s?Grotesk/i.test(css);
    const ff = /@font-face\s*\{[^}]*font-family\s*:\s*["']?Space Grotesk/i.test(css);
    expect(imp || ff).toBe(true);
  });

  it("sets body background to the dark theme's nuit token (sitewide default, not ivoire)", () => {
    const b = lc(bodyRules(css));
    expect(b).toMatch(/background(-color)?\s*:\s*[^;]*var\(--color-nuit\)/);
  });

  it("sets body text color to ivoire (readable against the dark nuit background)", () => {
    const b = lc(bodyRules(css));
    expect(b).toMatch(/(^|[;\s])color\s*:\s*[^;]*var\(--color-ivoire\)/);
  });
});
