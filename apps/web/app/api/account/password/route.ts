/** POST /api/account/password — change le mot de passe (vérifie l'actuel). */
import { z } from "zod";
import { AccountError, changeUserPassword } from "@lf/db/users";
import { getSessionUserId } from "../../../../lib/auth";
import { fail, readBody } from "../_shared";

export const runtime = "nodejs";

const Schema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password."),
    newPassword: z.string().min(8, "Your new password must be at least 8 characters."),
  })
  .refine((v) => v.currentPassword !== v.newPassword, {
    message: "Your new password must be different from the current one.",
  });

export async function POST(req: Request): Promise<Response> {
  const userId = await getSessionUserId(req);
  if (!userId) return fail(401, "Not signed in.");
  const body = await readBody(req, Schema);
  if (body instanceof Response) return body;
  try {
    await changeUserPassword(userId, body.currentPassword, body.newPassword);
    return Response.json({ ok: true });
  } catch (err) {
    if (err instanceof AccountError && err.code === "invalid_password") return fail(403, err.message);
    if (err instanceof AccountError && err.code === "not_found") return fail(404, err.message);
    throw err;
  }
}
