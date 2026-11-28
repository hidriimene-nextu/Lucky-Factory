/**
 * DELETE /api/account — supprime le compte connecté (mot de passe exigé).
 * Les commandes sont conservées mais détachées du compte ; la session est fermée.
 */
import { NextResponse } from "next/server";
import { z } from "zod";
import { AccountError, deleteUserAccount } from "@lf/db/users";
import { getSessionUserId, SESSION_COOKIE } from "../../../lib/auth";
import { fail, readBody } from "./_shared";

export const runtime = "nodejs";

const Schema = z.object({ password: z.string().min(1, "Enter your password to confirm.") });

export async function DELETE(req: Request): Promise<Response> {
  const userId = await getSessionUserId(req);
  if (!userId) return fail(401, "Not signed in.");
  const body = await readBody(req, Schema);
  if (body instanceof Response) return body;
  try {
    await deleteUserAccount(userId, body.password);
  } catch (err) {
    if (err instanceof AccountError && err.code === "invalid_password") return fail(403, err.message);
    if (err instanceof AccountError && err.code === "not_found") return fail(404, err.message);
    throw err;
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, "", { httpOnly: true, sameSite: "lax", path: "/", maxAge: 0 });
  return res;
}
