/**
 * DELETE /api/customizations/:id — supprime une création enregistrée (jamais
 * commandée) du compte connecté.
 */
import { deleteSavedCustomization } from "@lf/db/customizations";
import { getSessionUserId } from "../../../../lib/auth";

export const runtime = "nodejs";

export async function DELETE(req: Request, ctx: { params: Promise<{ id: string }> }): Promise<Response> {
  const userId = await getSessionUserId(req);
  if (!userId) return Response.json({ error: "Not signed in." }, { status: 401 });
  const { id } = await ctx.params;
  if (!(await deleteSavedCustomization(userId, id))) {
    return Response.json({ error: "This creation can't be deleted (not found or already ordered)." }, { status: 404 });
  }
  return Response.json({ ok: true });
}
