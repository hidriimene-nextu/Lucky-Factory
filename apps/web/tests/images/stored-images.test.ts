/**
 * Stockage durable des images des créations : la photo du vêtement et
 * l'aperçu IA sont copiés en base et servis par /api/images/:id.
 */
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import sharp from "sharp";

const SIGNED_IN = vi.hoisted(() => {
  process.env.LF_PGLITE_DIR = "memory://";
  delete process.env.DATABASE_URL;
  return { userId: "a0000000-0000-4000-8000-000000000002" };
});
vi.mock("../../lib/auth", async (orig) => ({
  ...(await orig<typeof import("../../lib/auth")>()),
  getSessionUserId: vi.fn(async () => SIGNED_IN.userId),
}));

import { closeDb, getDb } from "@lf/db/connection";
import { getStoredImage, purgeOrphanImages, saveImage, storedImageId } from "@lf/db/images";
import { persistImage } from "../../lib/image-store";
import { GET } from "../../app/api/images/[id]/route";
import { POST as saveCreation } from "../../app/api/customizations/route";

let png: Buffer;
let dataUri: string;

beforeAll(async () => {
  png = await sharp({ create: { width: 40, height: 30, channels: 3, background: { r: 200, g: 120, b: 80 } } }).png().toBuffer();
  dataUri = `data:image/png;base64,${png.toString("base64")}`;
});
afterAll(async () => {
  await closeDb();
});

describe("persistImage", () => {
  it("stores a data-URI image as WebP and returns its /api/images path", async () => {
    const url = await persistImage(dataUri, "garment");
    const id = storedImageId(url);
    expect(id).not.toBeNull();
    const img = await getStoredImage(id!);
    expect(img?.contentType).toBe("image/webp");
    expect((await sharp(Buffer.from(img!.bytes)).metadata()).format).toBe("webp");
  });

  it("downloads an AI preview from Replicate and stores it", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(new Response(new Uint8Array(png), { status: 200 }));
    const url = await persistImage("https://replicate.delivery/xezq/abc/output.png", "preview");
    expect(storedImageId(url)).not.toBeNull();
    fetchSpy.mockRestore();
  });

  it("never downloads from other hosts (no SSRF) and leaves site paths untouched", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    expect(await persistImage("https://evil.example/x.png", "preview")).toBe("https://evil.example/x.png");
    expect(await persistImage("http://169.254.169.254/latest", "preview")).toBe("http://169.254.169.254/latest");
    expect(await persistImage("/generated/model-lucky-hobo.webp", "preview")).toBe("/generated/model-lucky-hobo.webp");
    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });

  it("keeps the original link if the preview has already expired", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(new Response("gone", { status: 404 }));
    const src = "https://replicate.delivery/expired/output.png";
    expect(await persistImage(src, "preview")).toBe(src);
    fetchSpy.mockRestore();
  });
});

describe("GET /api/images/:id", () => {
  it("serves the image with long-lived caching", async () => {
    const id = await saveImage("preview", "image/png", png);
    const res = await GET(new Request(`http://localhost/api/images/${id}`), { params: Promise.resolve({ id }) });
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("image/png");
    expect(res.headers.get("cache-control")).toContain("immutable");
    expect(new Uint8Array(await res.arrayBuffer())).toEqual(new Uint8Array(png));
  });

  it("404s for an unknown or malformed id", async () => {
    const res = await GET(new Request("http://localhost/api/images/nope"), { params: Promise.resolve({ id: "nope" }) });
    expect(res.status).toBe(404);
  });
});

describe("saving a creation stores its images durably", () => {
  it("replaces the garment data URI and the AI link with stored images", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(new Response(new Uint8Array(png), { status: 200 }));
    const res = await saveCreation(
      new Request("http://localhost/api/customizations", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          imageUrl: dataUri,
          previewUrl: "https://replicate.delivery/xezq/def/output.png",
          bagModelId: "b0000000-0000-4000-8000-000000000002",
          options: { anses: "courte", details: [] },
          analysis: {
            adapte: true, matiere: "jean", couleurs: ["indigo"], etat: "bon", defauts: [], surface_cm2: 5000,
            modeles_compatibles: ["lucky-hobo"], raison: "Good denim.", confiance: 0.9,
          },
        }),
      }),
    );
    fetchSpy.mockRestore();
    expect(res.status).toBe(201);
    const body = (await res.json()) as { id: string; previewUrl: string };
    expect(storedImageId(body.previewUrl)).not.toBeNull();
    const db = await getDb();
    const { rows } = await db.query<{ image_url: string; preview_url: string }>(
      "SELECT image_url, preview_url FROM customization_requests WHERE id = $1::uuid",
      [body.id],
    );
    expect(storedImageId(rows[0]!.image_url)).not.toBeNull();
    expect(storedImageId(rows[0]!.preview_url)).not.toBeNull();
  });
});

describe("purge", () => {
  it("removes week-old images that no creation uses, keeps used ones", async () => {
    const db = await getDb();
    const orphan = await saveImage("preview", "image/png", png);
    await db.query("UPDATE stored_images SET created_at = now() - interval '8 days' WHERE id = $1::uuid", [orphan]);
    const used = await saveImage("preview", "image/png", png);
    await db.query("UPDATE stored_images SET created_at = now() - interval '8 days' WHERE id = $1::uuid", [used]);
    await db.query("UPDATE customization_requests SET preview_url = $1 WHERE id = 'e0000000-0000-4000-8000-000000000004'", [`/api/images/${used}`]);
    await purgeOrphanImages();
    expect(await getStoredImage(orphan)).toBeNull();
    expect(await getStoredImage(used)).not.toBeNull();
  });
});
