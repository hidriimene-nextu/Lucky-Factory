/**
 * DELETE /api/account — supprime le compte connecté (mot de passe exigé).
 * Les commandes sont conservées mais détachées du compte ; la session est fermée.
 */
import { NextResponse } from "next/server";
import { z } from "zod";
import { AccountError, deleteUserAccount } from "@lf/db/users";
import { countAttempts, recordAttempt } from "@lf/db/rate-limit";
import { getSessionUserId, SESSION_COOKIE, sessionCookieOptions } from "../../../lib/auth";
import { fail, readBody } from "./_shared";

export const runtime = "nodejs";

const Schema = z.object({ password: z.string().min(1, "Enter your password to confirm.") });

export async function DELETE(req: Request): Promise<Response> {
  const userId = await getSessionUserId(req);
  if (!userId) return fail(401, "Not signed in.");
  const body = await readBody(req, Schema);
  if (body instanceof Response) return body;
  if ((await countAttempts("password_user", userId, 15)) >= 5) {
    return fail(429, "Too many attempts. Please wait 15 minutes and try again.");
  }
  try {
    await deleteUserAccount(userId, body.password);
  } catch (err) {
    if (err instanceof AccountError && err.code === "invalid_password") {
      await recordAttempt("password_user", userId);
      return fail(403, err.message);
    }
    if (err instanceof AccountError && err.code === "not_found") return fail(404, err.message);
    throw err;
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, "", { ...sessionCookieOptions(), maxAge: 0 });
  return res;
}
