/**
 * GET /api/images/:id — sert une image stockée (photo de vêtement ou aperçu
 * IA d'une création). Les identifiants sont aléatoires et non devinables ;
 * une image ne change jamais, elle est donc mise en cache longtemps.
 */
import { getStoredImage } from "@lf/db/images";

export const runtime = "nodejs";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }): Promise<Response> {
  const { id } = await ctx.params;
  const image = await getStoredImage(id);
  if (!image) return new Response("Not found", { status: 404 });
  return new Response(Buffer.from(image.bytes), {
    status: 200,
    headers: {
      "Content-Type": image.contentType,
      "Content-Length": String(image.bytes.byteLength),
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
    },
  });
}
