import { describe, it, expect } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = process.cwd();

function readText(rel: string): string {
  const p = join(ROOT, rel);
  return existsSync(p) ? readFileSync(p, "utf8") : "";
}

/** Lenient JSON parse: tolerates full-line // comments, block comments and trailing commas. */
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

type Json = Record<string, unknown>;

function asObject(v: unknown): Json {
  return v !== null && typeof v === "object" && !Array.isArray(v) ? (v as Json) : {};
}

function asStringRecord(v: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, val] of Object.entries(asObject(v))) {
    if (typeof val === "string") out[k] = val;
  }
  return out;
}

const pkgText = readText("package.json");
const pkg = asObject(parseJsonc(pkgText));
const scripts = asStringRecord(pkg.scripts);
const allDeps: Record<string, string> = {
  ...asStringRecord(pkg.dependencies),
  ...asStringRecord(pkg.devDependencies),
};

const tsconfigText = readText("tsconfig.base.json");
const tsconfig = asObject(parseJsonc(tsconfigText));
const compilerOptions = asObject(tsconfig.compilerOptions);
const paths = asObject(compilerOptions.paths);

const gitignoreLines = readText(".gitignore")
  .split(/\r?\n/)
  .map((l) => l.trim())
  .filter((l) => l.length > 0 && !l.startsWith("#"));

const envKeys = new Set(
  readText(".env.example")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith("#"))
    .map((l) => l.replace(/^export\s+/, ""))
    .filter((l) => l.includes("="))
    .map((l) => l.slice(0, l.indexOf("=")).trim()),
);

const vitestConfig = readText("vitest.config.ts");

// exact "1.2.3" or caret "^1.2.3" (optional prerelease/build suffix)
const PINNED = /^\^?\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?$/;

const REQUIRED_DEPS = [
  "next",
  "react",
  "react-dom",
  "tailwindcss",
  "@tailwindcss/postcss",
  "zod",
  "pg",
  "@electric-sql/pglite",
  "stripe",
  "vitest",
  "@testing-library/react",
  "jsdom",
  "typescript",
  "@types/node",
  "@types/react",
  "@types/react-dom",
  "three",
  "@react-three/fiber",
  "@react-three/drei",
  "motion",
  "sharp",
  "tsx",
];

const PACKAGES = ["core", "ui", "db", "ai"] as const;

const ENV_KEYS = [
  "DATABASE_URL",
  "REPLICATE_API_TOKEN",
  "REPLICATE_VISION_MODEL",
  "REPLICATE_IMAGE_MODEL",
  "REPLICATE_UPSCALE_MODEL",
  "STRIPE_SECRET_KEY",
  "STRIPE_WEBHOOK_SECRET",
  "ADMIN_PASSWORD",
];

function gitignoreHas(entry: string): boolean {
  const variants = new Set([entry, `/${entry}`, `${entry}/`, `/${entry}/`, `${entry}/**`, `/${entry}/**`]);
  return gitignoreLines.some((l) => variants.has(l));
}

describe("setup-repo: root files exist", () => {
  it("package.json exists and is valid JSON object", () => {
    expect(pkgText.length > 0 && Object.keys(pkg).length > 0).toBe(true);
  });
  it("tsconfig.base.json exists and parses", () => {
    expect(tsconfigText.length > 0 && Object.keys(tsconfig).length > 0).toBe(true);
  });
  it(".gitignore exists", () => {
    expect(existsSync(join(ROOT, ".gitignore"))).toBe(true);
  });
  it(".env.example exists", () => {
    expect(existsSync(join(ROOT, ".env.example"))).toBe(true);
  });
  it("vitest.config.ts exists", () => {
    expect(existsSync(join(ROOT, "vitest.config.ts"))).toBe(true);
  });
});

describe("setup-repo: package.json dependencies", () => {
  for (const name of REQUIRED_DEPS) {
    it(`declares dependency ${name}`, () => {
      expect(Object.prototype.hasOwnProperty.call(allDeps, name)).toBe(true);
    });
    it(`pins ${name} to an exact or caret version`, () => {
      const v = allDeps[name] ?? "";
      expect(PINNED.test(v)).toBe(true);
    });
  }

  it("tailwindcss is v4", () => {
    const v = (allDeps["tailwindcss"] ?? "").replace(/^\^/, "");
    expect(v.split(".")[0] === "4").toBe(true);
  });

  it("no dependency uses '*' or 'latest'", () => {
    const bad = Object.values(allDeps).some((v) => v.trim() === "*" || v.trim() === "latest");
    expect(bad).toBe(false);
  });
});

describe("setup-repo: package.json scripts", () => {
  for (const name of ["typecheck", "test", "build:web", "dev"]) {
    it(`defines script ${name}`, () => {
      expect((scripts[name] ?? "").trim().length > 0).toBe(true);
    });
  }

  it("script images runs tsx scripts/generate-images.ts", () => {
    const s = scripts["images"] ?? "";
    expect(/\btsx\s+(\.\/)?scripts\/generate-images\.ts\b/.test(s)).toBe(true);
  });

  it("script images:check runs tsx scripts/check-images.ts", () => {
    const s = scripts["images:check"] ?? "";
    expect(/\btsx\s+(\.\/)?scripts\/check-images\.ts\b/.test(s)).toBe(true);
  });
});

describe("setup-repo: tsconfig.base.json path aliases", () => {
  for (const p of PACKAGES) {
    it(`maps @lf/${p}/* to packages/${p}/src/*`, () => {
      const target = paths[`@lf/${p}/*`];
      const ok =
        Array.isArray(target) &&
        target.length === 1 &&
        typeof target[0] === "string" &&
        (target[0] as string).replace(/^\.\//, "") === `packages/${p}/src/*`;
      expect(ok).toBe(true);
    });
  }
});

describe("setup-repo: vitest.config.ts", () => {
  for (const p of PACKAGES) {
    it(`mentions alias @lf/${p}`, () => {
      expect(vitestConfig.includes(`@lf/${p}`)).toBe(true);
    });
  }
  it("mentions the jsdom environment", () => {
    expect(vitestConfig.includes("jsdom")).toBe(true);
  });
  it("mentions the node environment", () => {
    expect(/["'`]node["'`]/.test(vitestConfig)).toBe(true);
  });
});

describe("setup-repo: .gitignore", () => {
  for (const entry of ["node_modules", ".next", ".data"]) {
    it(`ignores ${entry}`, () => {
      expect(gitignoreHas(entry)).toBe(true);
    });
  }
  it("ignores .env*.local", () => {
    expect(gitignoreHas(".env*.local")).toBe(true);
  });
});

describe("setup-repo: .env.example", () => {
  for (const key of ENV_KEYS) {
    it(`contains key ${key}`, () => {
      expect(envKeys.has(key)).toBe(true);
    });
  }
});
