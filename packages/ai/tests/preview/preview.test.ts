import { describe, expect, it, vi } from "vitest";
import {
  buildPreviewPrompt,
  DEFAULT_IMAGE_MODEL,
  generatePreview,
  PreviewError,
} from "@lf/ai/preview";
import { REFERENCE_BAG_IMAGE } from "../../src/reference-bag";

const MODEL = { slug: "sac-lune", name: "Sac Lune" };
const OPTS = {
  anses: "chain strap",
  details: ["gold zip", "inner pocket", "embroidered logo"],
  fabricLabel: "denim jacket",
};
const IMG = "https://example.com/garment.jpg";
const REAL = { REPLICATE_API_TOKEN: "t" };
const OUT = "https://cdn.example.com/out.webp";

const fakeRun = (impl: () => unknown) => vi.fn(async (..._a: unknown[]) => impl());

async function catchErr(p: Promise<unknown>): Promise<unknown> {
  try {
    await p;
  } catch (e) {
    return e;
  }
  throw new Error("expected rejection");
}

describe("DEFAULT_IMAGE_MODEL", () => {
  it("is an owner/name string", () => {
    expect(DEFAULT_IMAGE_MODEL).toMatch(/^[^/\s]+\/[^/\s]+$/);
  });
});

describe("PreviewError", () => {
  it("extends Error and keeps cause", () => {
    const c = new Error("x");
    const e = new PreviewError("boom");
    e.cause = c;
    expect(e).toBeInstanceOf(Error);
    expect(e.cause).toBe(c);
  });
});

describe("buildPreviewPrompt", () => {
  const p = buildPreviewPrompt(MODEL, OPTS);
  it("returns a non-empty string", () => {
    expect(typeof p).toBe("string");
    expect(p.length).toBeGreaterThan(0);
  });
  it("mentions the bag model name", () => expect(p).toContain("Sac Lune"));
  it("mentions the handle type", () => expect(p).toContain("chain strap"));
  it("mentions every detail", () => {
    for (const d of OPTS.details) expect(p).toContain(d);
  });
  it("mentions the fabric label when given", () => expect(p).toContain("denim jacket"));
  it("works without a fabric label", () => {
    const q = buildPreviewPrompt(MODEL, { anses: "short handle", details: [] });
    expect(q).toContain("Sac Lune");
    expect(q).toContain("short handle");
    expect(q).not.toContain("undefined");
  });
  it("names the customer's garment as the only source of material", () =>
    expect(p).toContain("Image 1 is the customer's garment: it is the ONLY source of material and colour"));
  it("always describes the same Y2K crescent hobo silhouette", () => {
    // Every bag shares the same shape (no more model choice in the wizard),
    // so this description must always be present, whatever the options.
    expect(p.toLowerCase()).toContain("crescent hobo");
    expect(p.toLowerCase()).toContain("croissant silhouette");
    expect(p.toLowerCase()).toContain("scalloped ruffles");
  });
  it("has the grey-mauve studio backdrop style direction", () => {
    expect(p.toLowerCase()).toContain("grey-mauve studio backdrop");
    expect(p.toLowerCase()).toContain("luxury e-commerce photography");
  });
});

describe("generatePreview mock mode", () => {
  it("returns the static mock url without calling run", async () => {
    const run = fakeRun(() => OUT);
    const r = await generatePreview(IMG, MODEL, OPTS, { env: {}, run: run as never });
    expect(run).not.toHaveBeenCalled();
    expect(r).toEqual({
      url: "/generated/model-sac-lune.webp",
      prompt: buildPreviewPrompt(MODEL, OPTS),
      mock: true,
    });
  });
});

describe("generatePreview model selection", () => {
  const modelOf = (run: ReturnType<typeof fakeRun>) => run.mock.calls[0][0];
  it("opts.model wins over env", async () => {
    const run = fakeRun(() => OUT);
    await generatePreview(IMG, MODEL, OPTS, {
      env: { ...REAL, REPLICATE_IMAGE_MODEL: "env/model" },
      model: "opt/model",
      run: run as never,
    });
    expect(modelOf(run)).toBe("opt/model");
  });
  it("env.REPLICATE_IMAGE_MODEL used when no opts.model", async () => {
    const run = fakeRun(() => OUT);
    await generatePreview(IMG, MODEL, OPTS, {
      env: { ...REAL, REPLICATE_IMAGE_MODEL: "env/model" },
      run: run as never,
    });
    expect(modelOf(run)).toBe("env/model");
  });
  it("falls back to DEFAULT_IMAGE_MODEL", async () => {
    const run = fakeRun(() => OUT);
    await generatePreview(IMG, MODEL, OPTS, { env: REAL, run: run as never });
    expect(modelOf(run)).toBe(DEFAULT_IMAGE_MODEL);
  });
});

describe("generatePreview real mode input", () => {
  it("default model gets the garment (fabric) first, then the reference bag (shape)", async () => {
    const run = fakeRun(() => OUT);
    await generatePreview(IMG, MODEL, OPTS, { env: REAL, run: run as never });
    expect(run).toHaveBeenCalledTimes(1);
    const [model, input, ropts] = run.mock.calls[0] as [string, Record<string, unknown>, { env: unknown }];
    expect(model).toBe("google/nano-banana");
    expect(input).toEqual({
      prompt: buildPreviewPrompt(MODEL, OPTS),
      image_input: [IMG, REFERENCE_BAG_IMAGE],
      aspect_ratio: "4:5",
      output_format: "png",
    });
    expect(REFERENCE_BAG_IMAGE).toMatch(/^data:image\/webp;base64,/);
    expect(ropts.env).toEqual(REAL);
  });

  it("retries without aspect_ratio if the model rejects it", async () => {
    let calls = 0;
    const run = fakeRun(() => {
      calls++;
      if (calls === 1) throw new Error("422: aspect_ratio is not one of the allowed values");
      return OUT;
    });
    const r = await generatePreview(IMG, MODEL, OPTS, { env: REAL, run: run as never });
    expect(r.url).toBe(OUT);
    const second = run.mock.calls[1]![1] as Record<string, unknown>;
    expect(second.aspect_ratio).toBeUndefined();
    expect(second.image_input).toEqual([IMG, REFERENCE_BAG_IMAGE]);
  });

  it("single-image models (e.g. flux-kontext) still get the garment as input_image", async () => {
    const run = fakeRun(() => OUT);
    await generatePreview(IMG, MODEL, OPTS, { env: REAL, run: run as never, model: "black-forest-labs/flux-kontext-pro" });
    const [, input] = run.mock.calls[0] as [string, Record<string, unknown>];
    expect(input).toEqual({
      prompt: buildPreviewPrompt(MODEL, OPTS),
      input_image: IMG,
      aspect_ratio: "4:5",
      output_format: "png",
    });
  });

  it("describes handles and finishes in plain English for the image model", () => {
    const p = buildPreviewPrompt(MODEL, { anses: "courte", details: ["clous", "poche-interieure", "broderie-initiales"] });
    expect(p).toContain("single short shoulder strap");
    expect(p).toContain("silver micro-studs");
    expect(p).toContain("embroidered initials");
    expect(p).not.toContain("poche-interieure");
    expect(p).not.toMatch(/Handle: courte/);
  });

  it("only draws the decorations that were chosen, and forbids the others", () => {
    const none = buildPreviewPrompt(MODEL, { anses: "courte", details: [] });
    expect(none).toContain("Decorations: none");
    expect(none).toContain("no studs, no rivets, no beads, no pearls");
    expect(none).toContain("no charms");
    const studs = buildPreviewPrompt(MODEL, { anses: "courte", details: ["clous"] });
    expect(studs).not.toContain("no studs");
    expect(studs).toContain("no charms");
  });

  it("embroiders the customer's own initials", () => {
    const p = buildPreviewPrompt(MODEL, { anses: "courte", details: ["broderie-initiales"], initiales: "EM" });
    expect(p).toContain('the initials "EM" embroidered');
    expect(p).not.toContain("no letters");
  });

  it("states the garment's colour and material explicitly", () => {
    const p = buildPreviewPrompt(MODEL, {
      anses: "courte",
      details: [],
      fabric: { material: "simili-cuir", colors: ["black"] },
    });
    expect(p).toContain("the garment's black faux leather");
  });
});

describe("generatePreview output normalisation", () => {
  const go = (out: unknown) =>
    generatePreview(IMG, MODEL, OPTS, { env: REAL, run: fakeRun(() => out) as never });

  it("string url", async () => {
    const r = await go(OUT);
    expect(r).toEqual({ url: OUT, prompt: buildPreviewPrompt(MODEL, OPTS), mock: false });
  });
  it("array -> first string", async () => {
    expect((await go([OUT, "https://cdn.example.com/2.webp"])).url).toBe(OUT);
  });
  it("object with url string", async () => {
    expect((await go({ url: OUT })).url).toBe(OUT);
  });
  it("object with url() returning string", async () => {
    expect((await go({ url: () => OUT })).url).toBe(OUT);
  });
  it("object with url() returning URL", async () => {
    expect((await go({ url: () => new URL(OUT) })).url).toBe(OUT);
  });
  it("http url accepted", async () => {
    expect((await go("http://cdn.example.com/a.webp")).url).toBe("http://cdn.example.com/a.webp");
  });
});

describe("generatePreview invalid output", () => {
  const go = (out: unknown) =>
    generatePreview(IMG, MODEL, OPTS, { env: REAL, run: fakeRun(() => out) as never });
  it.each([
    ["null", null],
    ["number", 42],
    ["empty array", []],
    ["object without url", { foo: "bar" }],
    ["non-http string", "data:image/png;base64,AAAA"],
    ["relative string", "/out.webp"],
  ])("%s -> PreviewError", async (_n, out) => {
    expect(await catchErr(go(out))).toBeInstanceOf(PreviewError);
  });
});

describe("generatePreview run failure", () => {
  it("wraps run errors in PreviewError keeping cause", async () => {
    const boom = new Error("replicate down");
    const run = vi.fn(async () => {
      throw boom;
    });
    const e = (await catchErr(
      generatePreview(IMG, MODEL, OPTS, { env: REAL, run: run as never }),
    )) as PreviewError;
    expect(e).toBeInstanceOf(PreviewError);
    expect(e.cause).toBe(boom);
  });
});
