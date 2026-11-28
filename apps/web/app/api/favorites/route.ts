/**
 * /api/favorites — favoris du compte connecté.
 *
 * GET : liste des slugs favoris. PUT `{ slugs: string[] }` : ajoute ces
 * produits (fusion, doublons et slugs inconnus ignorés). Les deux renvoient
 * `{ slugs }` (liste complète, la plus récente d'abord). 401 si non connecté :
 * le site garde alors les favoris dans le localStorage uniquement.
 */
import { z } from "zod";
import { addFavorites, listFavoriteSlugs } from "@lf/db/favorites";
import { getSessionUserId } from "../../../lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const BodySchema = z.object({
  slugs: z.array(z.string().min(1).max(200)).max(200),
});

export async function GET(req: Request): Promise<Response> {
  const userId = await getSessionUserId(req);
  if (!userId) return Response.json({ error: "Not signed in." }, { status: 401 });
  return Response.json({ slugs: await listFavoriteSlugs(userId) });
}

export async function PUT(req: Request): Promise<Response> {
  const userId = await getSessionUserId(req);
  if (!userId) return Response.json({ error: "Not signed in." }, { status: 401 });
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return Response.json({ error: "Invalid request body." }, { status: 400 });
  }
  const parsed = BodySchema.safeParse(raw);
  if (!parsed.success) return Response.json({ error: "Invalid request body." }, { status: 400 });
  return Response.json({ slugs: await addFavorites(userId, parsed.data.slugs) });
}
