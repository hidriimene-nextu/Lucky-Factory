import { existsSync, realpathSync } from "node:fs";
import { dirname, join, parse, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import type { NextConfig } from "next";

// Repo root (two levels above apps/web).
const repoRoot = fileURLToPath(new URL("../../", import.meta.url)).replace(/[\\/]$/, "");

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

const nextConfig: NextConfig = {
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
