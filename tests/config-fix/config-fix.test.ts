import { existsSync, readFileSync, realpathSync, statSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const nextConfigPath = resolve(repoRoot, "apps/web/next.config.ts");
const globalsPath = resolve(repoRoot, "apps/web/app/globals.css");
const appDir = resolve(repoRoot, "apps/web/app");

const read = (p: string): string => readFileSync(p, "utf8");

/** Strip // line comments and /* block comments *\/ (naive but fine for config). */
const stripJsComments = (s: string): string =>
  s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'`])\/\/.*$/gm, "$1");
const stripCssComments = (s: string): string => s.replace(/\/\*[\s\S]*?\*\//g, "");

function serverExternalPackages(): string[] | null {
  const src = stripJsComments(read(nextConfigPath));
  const m = src.match(/serverExternalPackages\s*:\s*\[([\s\S]*?)\]/);
  if (!m) return null;
  return [...m[1].matchAll(/["'`]([^"'`]+)["'`]/g)].map((x) => x[1]);
}

function cssLines(): string[] {
  return stripCssComments(read(globalsPath))
    .split(/\r?\n/)
    .map((l) => l.trim());
}

function sourceLineIndexes(): number[] {
  return cssLines()
    .map((l, i) => (/^@source\s/.test(l) ? i : -1))
    .filter((i) => i >= 0);
}

function sourcePaths(): string[] {
  return cssLines()
    .filter((l) => /^@source\s/.test(l))
    .map((l) => l.match(/^@source\s+(?:not\s+)?["']([^"']+)["']/)?.[1])
    .filter((p): p is string => typeof p === "string");
}

describe("config-fix: next.config.ts serverExternalPackages", () => {
  it("declares a serverExternalPackages array literal", () => {
    expect(serverExternalPackages()).not.toBeNull();
  });

  for (const pkg of ["@electric-sql/pglite", "pg", "sharp"]) {
    it(`serverExternalPackages contains "${pkg}"`, () => {
      expect((serverExternalPackages() ?? []).includes(pkg)).toBe(true);
    });
  }
});

describe("config-fix: next.config.ts existing behaviour preserved", () => {
  it("still sets turbopack.root", () => {
    const src = stripJsComments(read(nextConfigPath));
    expect(/turbopack\s*:\s*\{[\s\S]*?\broot\s*:/.test(src)).toBe(true);
  });

  it("still sets experimental.externalDir: true", () => {
    const src = stripJsComments(read(nextConfigPath));
    expect(/experimental\s*:\s*\{[\s\S]*?externalDir\s*:\s*true/.test(src)).toBe(true);
  });
});

describe("config-fix: globals.css @source for packages/ui", () => {
  it("has at least one @source line", () => {
    expect(sourceLineIndexes().length > 0).toBe(true);
  });

  it("an @source path resolves from apps/web/app to an existing directory", () => {
    const ok = sourcePaths().some((p) => {
      const abs = resolve(appDir, p);
      return existsSync(abs) && statSync(abs).isDirectory();
    });
    expect(ok).toBe(true);
  });

  it("an @source path resolves exactly to <repo>/packages/ui/src", () => {
    const target = realpathSync(resolve(repoRoot, "packages/ui/src"));
    const ok = sourcePaths().some((p) => {
      const abs = resolve(appDir, p);
      return existsSync(abs) && realpathSync(abs) === target;
    });
    expect(ok).toBe(true);
  });

  it("every @import line comes before the first @source line", () => {
    const lines = cssLines();
    const firstSource = lines.findIndex((l) => /^@source\s/.test(l));
    const lastImport = lines.reduce((acc, l, i) => (/^@import\s/.test(l) ? i : acc), -1);
    expect(firstSource >= 0 && lastImport < firstSource).toBe(true);
  });
});

describe("config-fix: globals.css existing imports preserved", () => {
  it('still imports "tailwindcss"', () => {
    expect(cssLines().some((l) => /^@import\s+["']tailwindcss["']/.test(l))).toBe(true);
  });

  it("still imports packages/ui/src/styles.css", () => {
    const target = resolve(repoRoot, "packages/ui/src/styles.css");
    const ok = cssLines().some((l) => {
      const m = l.match(/^@import\s+["']([^"']+)["']/);
      return !!m && resolve(appDir, m[1]) === target;
    });
    expect(ok).toBe(true);
  });
});
