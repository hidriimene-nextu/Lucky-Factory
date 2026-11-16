import { describe, expect, it } from "vitest";
import { metadata } from "../../app/layout";

describe("layout metadata", () => {
  it("has the default title", () => {
    const title = metadata.title as { default?: string };
    expect(title.default).toBe("Lucky Factory — sacs upcyclés premium");
  });

  it("has the title template", () => {
    const title = metadata.title as { template?: string };
    expect(title.template).toBe("%s · Lucky Factory");
  });

  it("has a non-empty description", () => {
    expect(typeof metadata.description).toBe("string");
    expect((metadata.description as string).trim().length).toBeGreaterThan(0);
  });
});
