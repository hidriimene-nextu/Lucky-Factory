import { describe, expect, it } from "vitest";
import { colors } from "@lf/ui/tokens";

type Icon = { src: string; sizes?: string; type?: string; purpose?: string };
type Manifest = Record<string, unknown> & { icons?: Icon[] };

async function getManifest(): Promise<Manifest> {
  const mod = await import("../../app/manifest");
  return (await mod.default()) as Manifest;
}

describe("app/manifest.ts", () => {
  it("name is Lucky Factory", async () => {
    expect((await getManifest()).name).toBe("Lucky Factory");
  });
  it("short_name is Lucky", async () => {
    expect((await getManifest()).short_name).toBe("Lucky");
  });
  it("lang is en (the site is in English)", async () => {
    expect((await getManifest()).lang).toBe("en");
  });
  it("start_url is /", async () => {
    expect((await getManifest()).start_url).toBe("/");
  });
  it("display is standalone", async () => {
    expect((await getManifest()).display).toBe("standalone");
  });
  it("theme_color is denim token", async () => {
    expect((await getManifest()).theme_color).toBe(colors.denim);
  });
  it("background_color is ivoire token", async () => {
    expect((await getManifest()).background_color).toBe(colors.ivoire);
  });
  it("has a 192x192 PNG icon at /icons/icon-192.png", async () => {
    const icons = (await getManifest()).icons ?? [];
    expect(icons).toContainEqual(
      expect.objectContaining({ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }),
    );
  });
  it("has a 512x512 PNG icon at /icons/icon-512.png", async () => {
    const icons = (await getManifest()).icons ?? [];
    expect(icons).toContainEqual(
      expect.objectContaining({ src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" }),
    );
  });
  it("has a maskable 512x512 PNG icon", async () => {
    const icons = (await getManifest()).icons ?? [];
    const maskable = icons.filter(
      (i) => i.sizes === "512x512" && i.type === "image/png" && (i.purpose ?? "").split(/\s+/).includes("maskable"),
    );
    expect(maskable.length).toBeGreaterThan(0);
  });
});
