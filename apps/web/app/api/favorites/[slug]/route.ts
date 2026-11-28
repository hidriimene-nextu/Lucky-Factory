/** DELETE /api/favorites/:slug — retire un produit des favoris du compte connecté. */
import { removeFavorite } from "@lf/db/favorites";
import { getSessionUserId } from "../../../../lib/auth";

export const runtime = "nodejs";

export async function DELETE(req: Request, ctx: { params: Promise<{ slug: string }> }): Promise<Response> {
  const userId = await getSessionUserId(req);
  if (!userId) return Response.json({ error: "Not signed in." }, { status: 401 });
  const { slug } = await ctx.params;
  return Response.json({ slugs: await removeFavorite(userId, decodeURIComponent(slug)) });
}
