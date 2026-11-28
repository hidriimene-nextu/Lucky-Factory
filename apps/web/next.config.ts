import { existsSync, realpathSync } from "node:fs";
import { dirname, join, parse, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import type { NextConfig } from "next";

// Repo root (two levels above apps/web).
const repoRoot = fileURLToPath(new URL("../../", import.meta.url)).replace(/[\\/]$/, "");

/**
 * `next dev`/`next build` est lancé avec `apps/web` comme répertoire de
 * projet (`next dev apps/web`), donc Next.js ne charge ses fichiers `.env*`
 * QUE depuis `apps/web/`, jamais depuis la racine du monorepo. Comme toutes
 * les variables (DATABASE_URL, REPLICATE_*, STRIPE_*...) sont documentées
 * dans `.env.example` à la racine, on charge ici le `.env.local` (ou `.env`
 * en repli) de la racine AVANT que Next.js construise sa config, pour que
 * ces variables soient déjà dans `process.env` quand Next fait son propre
 * chargement. `process.loadEnvFile` n'écrase jamais une variable déjà
 * définie, donc un `apps/web/.env.local` (si quelqu'un en ajoute un un jour)
 * resterait prioritaire, comme Next.js le fait nativement.
 */
for (const name of [".env.local", ".env"]) {
  const p = join(repoRoot, name);
  if (existsSync(p)) {
    process.loadEnvFile(p);
    break;
  }
}

/**
 * node_modules at the repo root may be a symlink to a folder outside the repo
 * (shared deps between worktrees). Turbopack refuses to resolve files outside
 * its root, so use the closest common ancestor of the repo root and the real
 * node_modules location. With a regular install this is simply the repo root.
 */
function commonAncestor(a: string, b: string): string {
  let dir = a;
  while (relative(dir, b).startsWith("..") && dir !== parse(dir).root) {
    dir = dirname(dir);
  }
  return dir;
}

function resolveWorkspaceRoot(): string {
  const nm = join(repoRoot, "node_modules");
  if (!existsSync(nm)) return repoRoot;
  const realNm = realpathSync(nm);
  return commonAncestor(realpathSync(repoRoot), realNm).replace(new RegExp(`\\${sep}$`), "") || repoRoot;
}

const workspaceRoot = resolveWorkspaceRoot();

/** En-têtes de sécurité appliqués à toutes les pages et API. */
const SECURITY_HEADERS = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(self)" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  ...(process.env.NODE_ENV === "production"
    ? [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" }]
    : []),
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: SECURITY_HEADERS }];
  },
  outputFileTracingRoot: workspaceRoot,
  // Native / WASM server deps: keep them out of the server bundle.
  serverExternalPackages: ["@electric-sql/pglite", "pg", "sharp"],
  turbopack: {
    root: workspaceRoot,
  },
  experimental: {
    // Allow importing source from ../../packages/* (e.g. @lf/ui, @lf/core).
    externalDir: true,
  },
};

export default nextConfig;
