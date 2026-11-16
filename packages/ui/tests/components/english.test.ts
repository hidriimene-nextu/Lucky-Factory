import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";

const DIR = resolve(__dirname, "../../src/components");
const FILES = readdirSync(DIR).filter((f) => f.endsWith(".tsx"));
const FRENCH = [/[éèàêâîôûçÉÈÀ]/, /Diminuer/i, /Augmenter/i, /NOUVEAUTÉ/i, /UPCYCLÉ/i, /ÉDITION/i, /Chargement/i, /LIMITÉE/i];
// Internal kind identifiers shared with @lf/core/schemas (data values, not UI text) are allowed.
const ALLOWED_IDENTIFIERS = /\b(nouveaute|upcycle|edition-limitee)\b/g;

// Strip // and /* */ comments (including JSX {/* */}) while preserving string literals.
function stripComments(src: string): string {
  let out = "";
  let i = 0;
  let quote: string | null = null;
  while (i < src.length) {
    const c = src[i];
    const n = src[i + 1];
    if (quote) {
      out += c;
      if (c === "\\") { out += n ?? ""; i += 2; continue; }
      if (c === quote) quote = null;
      i++;
      continue;
    }
    if (c === "/" && n === "*") {
      const end = src.indexOf("*/", i + 2);
      i = end === -1 ? src.length : end + 2;
      continue;
    }
    if (c === "/" && n === "/" && src[i - 1] !== ":") {
      const end = src.indexOf("\n", i);
      i = end === -1 ? src.length : end;
      continue;
    }
    if (c === '"' || c === "'" || c === "`") quote = c;
    out += c;
    i++;
  }
  return out;
}

describe("packages/ui components are in English", () => {
  it("finds component files", () => {
    expect(FILES.length).toBeGreaterThan(0);
  });

  it.each(FILES)("%s has no French UI text outside comments", (file) => {
    const code = stripComments(readFileSync(join(DIR, file), "utf8"));
    const hits = code
      .split("\n")
      .map((line, idx) => ({ line: line.trim().replace(ALLOWED_IDENTIFIERS, ""), idx: idx + 1 }))
      .filter(({ line }) => FRENCH.some((re) => re.test(line)));
    expect(hits.map((h) => `${file}:${h.idx}: ${h.line}`)).toEqual([]);
  });
});
