import { describe, it, expect } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

const ROOT = process.cwd();

function readText(rel: string): string {
  const p = join(ROOT, rel);
  return existsSync(p) ? readFileSync(p, "utf8") : "";
}

/** Lenient JSON parse: tolerates comments and trailing commas. */
function parseJsonc(text: string): unknown {
  const stripped = text
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/^\s*\/\/.*$/gm, "")
    .replace(/,(\s*[}\]])/g, "$1");
  try {
    return JSON.parse(stripped);
  } catch {
    return null;
  }
}

function asObject(v: unknown): Record<string, unknown> {
  return v !== null && typeof v === "object" && !Array.isArray(v)
    ? (v as Record<string, unknown>)
    : {};
}

/** All specifiers from CSS @import statements: @import "x"; @import url(x); @import 'x' layer(..). */
function cssImports(css: string): string[] {
  const out: string[] = [];
  const re = /@import\s+(?:url\(\s*)?["']?([^"')\s;]+)["']?/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(css)) !== null) out.push(m[1]);
  return out;
}

const GLOBALS = "apps/web/app/globals.css";
const UI_STYLES_SUFFIX = /packages\/ui\/src\/styles\.css$/;

describe("setup-next: required files exist", () => {
  const required = [
    "apps/web/postcss.config.mjs",
    "apps/web/next.config.ts",
    "apps/web/tsconfig.json",
    "apps/web/app/layout.tsx",
    "apps/web/app/page.tsx",
    "apps/web/app/globals.css",
    "packages/ui/src/styles.css",
  ];
  for (const rel of required) {
    it(`${rel} exists`, () => {
      expect(existsSync(join(ROOT, rel))).toBe(true);
    });
  }
});

describe("setup-next: postcss config", () => {
  it("references @tailwindcss/postcss", () => {
    expect(readText("apps/web/postcss.config.mjs").includes("@tailwindcss/postcss")).toBe(true);
  });
});

describe("setup-next: globals.css", () => {
  it("imports tailwindcss", () => {
    expect(cssImports(readText(GLOBALS)).includes("tailwindcss")).toBe(true);
  });

  it("imports a path ending in packages/ui/src/styles.css", () => {
    expect(cssImports(readText(GLOBALS)).some((s) => UI_STYLES_SUFFIX.test(s))).toBe(true);
  });

  it("the packages/ui/src/styles.css import resolves to an existing file relative to globals.css", () => {
    const spec = cssImports(readText(GLOBALS)).find((s) => UI_STYLES_SUFFIX.test(s));
    const ok =
      spec !== undefined && existsSync(resolve(dirname(join(ROOT, GLOBALS)), spec));
    expect(ok).toBe(true);
  });
});

describe("setup-next: tsconfig", () => {
  it('apps/web/tsconfig.json "extends" points to ../../tsconfig.base.json', () => {
    const ext = asObject(parseJsonc(readText("apps/web/tsconfig.json"))).extends;
    const ok =
      typeof ext === "string" &&
      resolve(join(ROOT, "apps/web"), ext) === resolve(ROOT, "tsconfig.base.json");
    expect(ok).toBe(true);
  });
});

describe("setup-next: layout.tsx", () => {
  it('contains lang="fr"', () => {
    expect(/lang\s*=\s*(?:"fr"|'fr'|\{\s*["']fr["']\s*\})/.test(readText("apps/web/app/layout.tsx"))).toBe(true);
  });

  it("exports metadata", () => {
    expect(/export\s+(?:const|let|var)\s+metadata\b/.test(readText("apps/web/app/layout.tsx"))).toBe(true);
  });

  it("metadata mentions Lucky Factory", () => {
    const src = readText("apps/web/app/layout.tsx");
    const idx = src.search(/export\s+(?:const|let|var)\s+metadata\b/);
    expect(idx >= 0 && src.slice(idx).includes("Lucky Factory")).toBe(true);
  });
});
