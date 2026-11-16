import { describe, expect, it, vi } from "vitest";
import {
  ANALYSIS_PROMPT,
  AnalysisError,
  DEFAULT_VISION_MODEL,
  analyzeFabric,
} from "@lf/ai/analyze";
import { FabricAnalysisSchema } from "@lf/core/schemas";

const REAL = { REPLICATE_API_TOKEN: "t" };
const IMG = "https://example.com/fabric.jpg";

const VALID = {
  adapte: true,
  matiere: "jean",
  couleurs: ["blue"],
  etat: "bon",
  defauts: [],
  surface_cm2: 1200,
  modeles_compatibles: ["tote"],
  raison: "Sturdy and clean fabric",
  confiance: 0.9,
};
const VALID_JSON = JSON.stringify(VALID);

const FRENCH_ACCENTS = /[éèàêçâîôûù]/i;

function fakeRun(...outputs: unknown[]) {
  let i = 0;
  return vi.fn(async (..._args: unknown[]) => {
    const o = outputs[Math.min(i, outputs.length - 1)];
    i++;
    return o;
  });
}

type RunFn = NonNullable<Parameters<typeof analyzeFabric>[1]>["run"];
const asRun = (f: unknown) => f as RunFn;

describe("analyzeFabric — mock mode", () => {
  it("returns a valid, deterministic analysis without calling run", async () => {
    const run = fakeRun(VALID_JSON);
    const a = await analyzeFabric(IMG, { env: {}, run: asRun(run) });
    const b = await analyzeFabric(IMG, { env: {}, run: asRun(run) });
    expect(FabricAnalysisSchema.safeParse(a).success).toBe(true);
    expect(b).toEqual(a);
    expect(run).not.toHaveBeenCalled();
  });

  it("varies for at least some different images", async () => {
    const results = await Promise.all(
      Array.from({ length: 20 }, (_, i) =>
        analyzeFabric(`https://example.com/img-${i}.jpg`, { env: {} }),
      ),
    );
    for (const r of results) expect(FabricAnalysisSchema.safeParse(r).success).toBe(true);
    const distinct = new Set(results.map((r) => JSON.stringify(r)));
    expect(distinct.size).toBeGreaterThan(1);
  });
});

describe("analyzeFabric — mock mode texts are English", () => {
  it("produces raison, couleurs and defauts without French accents", async () => {
    const results = await Promise.all(
      Array.from({ length: 40 }, (_, i) =>
        analyzeFabric(`https://example.com/english-${i}.jpg`, { env: {} }),
      ),
    );
    for (const r of results) {
      for (const text of [r.raison, ...r.couleurs, ...r.defauts]) {
        expect(text).not.toMatch(FRENCH_ACCENTS);
      }
      expect(r.raison).not.toMatch(/\b(tissu|sac|surface de tissu|trop)\b/i);
      for (const c of r.couleurs) {
        expect(["bleu", "noir", "blanc", "marron", "rouge", "vert", "gris"]).not.toContain(c);
      }
    }
  });
});

describe("analyzeFabric — model selection", () => {
  it("uses opts.model over env and default", async () => {
    const run = fakeRun(VALID_JSON);
    await analyzeFabric(IMG, {
      env: { ...REAL, REPLICATE_VISION_MODEL: "env/model" },
      model: "opt/model",
      run: asRun(run),
    });
    expect(run.mock.calls[0][0]).toBe("opt/model");
  });

  it("uses env.REPLICATE_VISION_MODEL over default", async () => {
    const run = fakeRun(VALID_JSON);
    await analyzeFabric(IMG, {
      env: { ...REAL, REPLICATE_VISION_MODEL: "env/model" },
      run: asRun(run),
    });
    expect(run.mock.calls[0][0]).toBe("env/model");
  });

  it("falls back to DEFAULT_VISION_MODEL", async () => {
    expect(DEFAULT_VISION_MODEL).toMatch(/^[^/\s]+\/[^/\s]+$/);
    const run = fakeRun(VALID_JSON);
    await analyzeFabric(IMG, { env: REAL, run: asRun(run) });
    expect(run.mock.calls[0][0]).toBe(DEFAULT_VISION_MODEL);
  });
});

describe("analyzeFabric — run input", () => {
  it("passes prompt, image, numeric max_tokens and env", async () => {
    const run = fakeRun(VALID_JSON);
    await analyzeFabric(IMG, { env: REAL, run: asRun(run) });
    expect(run).toHaveBeenCalledTimes(1);
    const [, input, opts] = run.mock.calls[0] as [string, Record<string, unknown>, { env: unknown }];
    expect(input.prompt).toBe(ANALYSIS_PROMPT);
    expect(input.image).toBe(IMG);
    expect(typeof input.max_tokens).toBe("number");
    expect(opts.env).toEqual(REAL);
  });
});

describe("analyzeFabric — output parsing", () => {
  it("parses a plain string output", async () => {
    const run = fakeRun(VALID_JSON);
    expect(await analyzeFabric(IMG, { env: REAL, run: asRun(run) })).toEqual(VALID);
  });

  it("joins a chunked array output", async () => {
    const chunks = [VALID_JSON.slice(0, 7), VALID_JSON.slice(7, 40), VALID_JSON.slice(40)];
    const run = fakeRun(chunks);
    expect(await analyzeFabric(IMG, { env: REAL, run: asRun(run) })).toEqual(VALID);
    expect(run).toHaveBeenCalledTimes(1);
  });

  it("extracts JSON from ```json fences", async () => {
    const run = fakeRun("```json\n" + JSON.stringify(VALID, null, 2) + "\n```");
    expect(await analyzeFabric(IMG, { env: REAL, run: asRun(run) })).toEqual(VALID);
    expect(run).toHaveBeenCalledTimes(1);
  });

  it("extracts JSON surrounded by text", async () => {
    const run = fakeRun(`Voici mon analyse : ${VALID_JSON} J'espère que cela aide.`);
    expect(await analyzeFabric(IMG, { env: REAL, run: asRun(run) })).toEqual(VALID);
    expect(run).toHaveBeenCalledTimes(1);
  });
});

describe("analyzeFabric — retry and errors", () => {
  it("retries once after invalid output and succeeds", async () => {
    const run = fakeRun("désolé, je ne peux pas", VALID_JSON);
    expect(await analyzeFabric(IMG, { env: REAL, run: asRun(run) })).toEqual(VALID);
    expect(run).toHaveBeenCalledTimes(2);
  });

  it("throws AnalysisError after two invalid outputs, exactly 2 calls", async () => {
    const run = fakeRun("pas de json", "toujours pas", VALID_JSON);
    await expect(analyzeFabric(IMG, { env: REAL, run: asRun(run) })).rejects.toBeInstanceOf(
      AnalysisError,
    );
    expect(run).toHaveBeenCalledTimes(2);
  });

  it("treats schema-invalid JSON (confiance 2) as invalid", async () => {
    const bad = JSON.stringify({ ...VALID, confiance: 2 });
    const run = fakeRun(bad, bad);
    await expect(analyzeFabric(IMG, { env: REAL, run: asRun(run) })).rejects.toBeInstanceOf(
      AnalysisError,
    );
    expect(run).toHaveBeenCalledTimes(2);
  });

  it("wraps errors thrown by run in AnalysisError", async () => {
    const boom = new Error("network down");
    const run = vi.fn(async () => {
      throw boom;
    });
    const err = await analyzeFabric(IMG, { env: REAL, run: asRun(run) }).catch((e) => e);
    expect(err).toBeInstanceOf(AnalysisError);
    expect(err).toBeInstanceOf(Error);
  });
});

describe("ANALYSIS_PROMPT", () => {
  it("names every FabricAnalysis field and asks for JSON", () => {
    expect(typeof ANALYSIS_PROMPT).toBe("string");
    for (const f of [
      "adapte",
      "matiere",
      "couleurs",
      "etat",
      "defauts",
      "surface_cm2",
      "modeles_compatibles",
      "raison",
      "confiance",
    ]) {
      expect(ANALYSIS_PROMPT).toContain(f);
    }
    expect(ANALYSIS_PROMPT).toMatch(/JSON/);
  });

  it("is written in English and asks for English text fields", () => {
    expect(ANALYSIS_PROMPT).toContain("JSON");
    expect(ANALYSIS_PROMPT).toContain("English");
    expect(ANALYSIS_PROMPT).not.toContain("é");
    expect(ANALYSIS_PROMPT).not.toMatch(FRENCH_ACCENTS);
    expect(ANALYSIS_PROMPT).not.toMatch(/en français|vêtement|tissu|Réponds/i);
  });
});
