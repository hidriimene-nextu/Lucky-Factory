/**
 * POST /api/account/password — change le mot de passe (vérifie l'actuel).
 * Toutes les autres sessions du compte sont invalidées ; la session courante
 * reçoit un nouveau cookie et reste connectée.
 */
import { NextResponse } from "next/server";
import { z } from "zod";
import { passwordProblem, PASSWORD_MAX } from "@lf/core/password";
import { AccountError, changeUserPassword, getAccountProfile, getSessionVersion } from "@lf/db/users";
import { countAttempts, recordAttempt } from "@lf/db/rate-limit";
import { getSessionUserId, sessionSecret, setSessionCookie } from "../../../../lib/auth";
import { fail, readBody } from "../_shared";

export const runtime = "nodejs";

const Schema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password.").max(256),
    newPassword: z.string().max(PASSWORD_MAX),
  })
  .refine((v) => v.currentPassword !== v.newPassword, {
    message: "Your new password must be different from the current one.",
  });

export async function POST(req: Request): Promise<Response> {
  const secret = sessionSecret();
  const userId = await getSessionUserId(req);
  if (!userId || !secret) return fail(401, "Not signed in.");
  const body = await readBody(req, Schema);
  if (body instanceof Response) return body;

  if ((await countAttempts("password_user", userId, 15)) >= 5) {
    return fail(429, "Too many attempts. Please wait 15 minutes and try again.");
  }
  const profile = await getAccountProfile(userId);
  const problem = passwordProblem(body.newPassword, profile?.email);
  if (problem) return fail(400, problem);

  try {
    await changeUserPassword(userId, body.currentPassword, body.newPassword);
  } catch (err) {
    if (err instanceof AccountError && err.code === "invalid_password") {
      await recordAttempt("password_user", userId);
      return fail(403, err.message);
    }
    if (err instanceof AccountError && err.code === "not_found") return fail(404, err.message);
    throw err;
  }
  const res = NextResponse.json({ ok: true });
  await setSessionCookie(res, userId, secret, (await getSessionVersion(userId)) ?? 0);
  return res;
}
