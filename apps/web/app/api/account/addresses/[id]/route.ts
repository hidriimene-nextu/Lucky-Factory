/**
 * /api/account/addresses/:id — PATCH : modifie l'adresse (corps complet) ou,
 * avec `{ "makeDefault": true }` seul, la définit comme adresse par défaut.
 * DELETE : supprime l'adresse. Les deux renvoient la liste à jour.
 */
import { z } from "zod";
import { AddressInputSchema, deleteAddress, listAddresses, setDefaultAddress, updateAddress } from "@lf/db/addresses";
import { getSessionUserId } from "../../../../../lib/auth";
import { fail, readBody } from "../../_shared";

export const runtime = "nodejs";

type Ctx = { params: Promise<{ id: string }> };

const PatchSchema = z.union([z.object({ makeDefault: z.literal(true) }).strict(), AddressInputSchema]);

export async function PATCH(req: Request, ctx: Ctx): Promise<Response> {
  const userId = await getSessionUserId(req);
  if (!userId) return fail(401, "Not signed in.");
  const { id } = await ctx.params;
  const body = await readBody(req, PatchSchema);
  if (body instanceof Response) return body;
  const ok =
    "makeDefault" in body ? await setDefaultAddress(userId, id) : Boolean(await updateAddress(userId, id, body));
  if (!ok) return fail(404, "Address not found.");
  return Response.json({ addresses: await listAddresses(userId) });
}

export async function DELETE(req: Request, ctx: Ctx): Promise<Response> {
  const userId = await getSessionUserId(req);
  if (!userId) return fail(401, "Not signed in.");
  const { id } = await ctx.params;
  if (!(await deleteAddress(userId, id))) return fail(404, "Address not found.");
  return Response.json({ addresses: await listAddresses(userId) });
}
