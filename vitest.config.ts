import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const pkgSrc = (name: string): string =>
  fileURLToPath(new URL(`./packages/${name}/src`, import.meta.url));

const alias = {
  "@lf/core": pkgSrc("core"),
  "@lf/ui": pkgSrc("ui"),
  "@lf/db": pkgSrc("db"),
  "@lf/ai": pkgSrc("ai"),
};

const exclude = ["**/node_modules/**", "**/.next/**", "**/.graph/**"];

export default defineConfig({
  resolve: { alias },
  test: {
    exclude,
    projects: [
      {
        resolve: { alias },
        test: {
          name: "node",
          environment: "node",
          include: ["**/*.test.ts"],
          exclude,
        },
      },
      {
        resolve: { alias },
        test: {
          name: "jsdom",
          environment: "jsdom",
          include: ["**/*.test.tsx"],
          exclude,
        },
      },
    ],
  },
});
