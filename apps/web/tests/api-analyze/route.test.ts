import { beforeAll, describe, expect, it, vi } from "vitest";
import sharp from "sharp";
import { FabricAnalysisSchema } from "@lf/core/schemas";
import { buildRequest, makePng, pngFile } from "./helpers";

// Ces routes sont réservées aux comptes connectés : on simule une session
// valide (compte client du jeu de démo). Le cas « non connecté » est testé à part.
const SIGNED_IN = vi.hoisted(() => {
  process.env.LF_PGLITE_DIR ??= "memory://";
  return { userId: "a0000000-0000-4000-8000-000000000002" as string | null };
});
vi.mock("../../lib/auth", async (orig) => ({
  ...(await orig<typeof import("../../lib/auth")>()),
  getSessionUserId: vi.fn(async () => SIGNED_IN.userId),
}));


delete process.env.REPLICATE_API_TOKEN;

type RouteModule = typeof import("../../app/api/analyze/route");
let POST: RouteModule["POST"];
let png: Buffer;

const FRENCH_ACCENTS = /[éèàêç]/i;
const FRENCH_WORDS = /format non|vêtement|tissu|requête|erreur|introuvable|désolé|manquante|invalide\b/i;

function expectEnglish(message: unknown): void {
  expect(typeof message).toBe("string");
  expect(message as string).not.toMatch(FRENCH_ACCENTS);
  expect(message as string).not.toMatch(FRENCH_WORDS);
}

beforeAll(async () => {
  delete process.env.REPLICATE_API_TOKEN;
  ({ POST } = await import("../../app/api/analyze/route"));
  png = await makePng(2400, 1800);
});

async function expect400(res: Response): Promise<string> {
  expect(res.status).toBe(400);
  const body = (await res.json()) as { error?: unknown };
  expect(typeof body.error).toBe("string");
  expect((body.error as string).length).toBeGreaterThan(0);
  expectEnglish(body.error);
  return body.error as string;
}

describe("POST /api/analyze", () => {
  it("lets a guest analyse 3 photos a day, then asks them to sign in", async () => {
    SIGNED_IN.userId = null;
    try {
      const guest = () => {
        const r = buildRequest(pngFile(png));
        r.headers.set("x-forwarded-for", "203.0.113.50");
        return r;
      };
      for (let i = 0; i < 3; i++) expect((await POST(guest())).status).toBe(200);
      const res = await POST(guest());
      expect(res.status).toBe(429);
      expect(((await res.json()) as { code?: string }).code).toBe("guest_limit");
    } finally {
      SIGNED_IN.userId = "a0000000-0000-4000-8000-000000000002";
    }
  });

  it("returns 200 with { analysis, imageUrl } and analysis passes FabricAnalysisSchema", async () => {
    const res = await POST(buildRequest(pngFile(png)));
    expect(res.status).toBe(200);
    const body = (await res.json()) as { analysis: unknown; imageUrl: unknown };
    expect(body).toHaveProperty("analysis");
    expect(body).toHaveProperty("imageUrl");
    expect(FabricAnalysisSchema.safeParse(body.analysis).success).toBe(true);
  });

  it("returns a webp data URI whose decoded image long side is <= 1200px", async () => {
    const res = await POST(buildRequest(pngFile(png)));
    expect(res.status).toBe(200);
    const { imageUrl } = (await res.json()) as { imageUrl: string };
    expect(imageUrl.startsWith("data:image/webp;base64,")).toBe(true);
    const decoded = Buffer.from(imageUrl.slice("data:image/webp;base64,".length), "base64");
    const meta = await sharp(decoded).metadata();
    expect(meta.format).toBe("webp");
    expect(Math.max(meta.width ?? 0, meta.height ?? 0)).toBeLessThanOrEqual(1200);
    expect(Math.max(meta.width ?? 0, meta.height ?? 0)).toBe(1200);
  });

  it("returns 400 when the image field is missing", async () => {
    await expect400(await POST(buildRequest()));
  });

  it("returns 400 when the file is sent under another field name", async () => {
    await expect400(await POST(buildRequest(pngFile(png), "photo")));
  });

  it("returns 400 mentioning accepted formats for text/plain", async () => {
    const file = new File([new Uint8Array(Buffer.from("bonjour"))], "veste.txt", { type: "text/plain" });
    const error = await expect400(await POST(buildRequest(file)));
    expect(error.toLowerCase()).toMatch(/jpe?g/);
    expect(error.toLowerCase()).toMatch(/png/);
    expect(error.toLowerCase()).toMatch(/webp/);
    expect(error.toLowerCase()).toMatch(/unsupported format/);
  });

  it("returns 400 mentioning accepted formats for image/gif", async () => {
    const gif = await sharp({
      create: { width: 10, height: 10, channels: 3, background: { r: 0, g: 0, b: 0 } },
    })
      .gif()
      .toBuffer();
    const file = new File([new Uint8Array(gif)], "veste.gif", { type: "image/gif" });
    const error = await expect400(await POST(buildRequest(file)));
    expect(error.toLowerCase()).toMatch(/png/);
    expect(error.toLowerCase()).toMatch(/webp/);
    expect(error.toLowerCase()).toMatch(/unsupported format/);
  });

  it("returns 400 when the file exceeds 8 MB", async () => {
    const big = Buffer.alloc(9 * 1024 * 1024, 1);
    await expect400(await POST(buildRequest(pngFile(big))));
  });

  it("returns 400 for corrupt bytes declared as image/png", async () => {
    const corrupt = Buffer.from("ceci n'est pas une image PNG valide".repeat(20));
    await expect400(await POST(buildRequest(pngFile(corrupt))));
  });

  it("returns a mock analysis whose texts (raison, couleurs, defauts) are English", async () => {
    const res = await POST(buildRequest(pngFile(png)));
    expect(res.status).toBe(200);
    const { analysis } = (await res.json()) as {
      analysis: { raison: string; couleurs: string[]; defauts: string[] };
    };
    for (const text of [analysis.raison, ...analysis.couleurs, ...analysis.defauts]) {
      expect(text).not.toMatch(FRENCH_ACCENTS);
    }
  });

  it("returns the same analysis for the same image (deterministic mock)", async () => {
    const a = await POST(buildRequest(pngFile(png)));
    const b = await POST(buildRequest(pngFile(png)));
    expect(a.status).toBe(200);
    expect(b.status).toBe(200);
    const ja = (await a.json()) as { analysis: unknown };
    const jb = (await b.json()) as { analysis: unknown };
    expect(ja.analysis).toEqual(jb.analysis);
  });
});
