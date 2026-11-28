/** /api/account/addresses — carnet d'adresses du compte connecté (GET liste, POST création). */
import { AddressInputSchema, createAddress, listAddresses } from "@lf/db/addresses";
import { getSessionUserId } from "../../../../lib/auth";
import { fail, readBody } from "../_shared";

export const runtime = "nodejs";

export async function GET(req: Request): Promise<Response> {
  const userId = await getSessionUserId(req);
  if (!userId) return fail(401, "Not signed in.");
  return Response.json({ addresses: await listAddresses(userId) });
}

export async function POST(req: Request): Promise<Response> {
  const userId = await getSessionUserId(req);
  if (!userId) return fail(401, "Not signed in.");
  const body = await readBody(req, AddressInputSchema);
  if (body instanceof Response) return body;
  await createAddress(userId, body);
  return Response.json({ addresses: await listAddresses(userId) }, { status: 201 });
}
