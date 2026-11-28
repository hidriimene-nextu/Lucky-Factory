/** PATCH /api/account/profile — modifie nom, e-mail, téléphone et newsletter du compte connecté. */
import { z } from "zod";
import { AccountError, updateAccountProfile } from "@lf/db/users";
import { getSessionUserId } from "../../../../lib/auth";
import { fail, readBody } from "../_shared";

export const runtime = "nodejs";

const Schema = z.object({
  name: z.string().trim().min(1, "Name is required.").max(120),
  email: z.email("Enter a valid e-mail address."),
  phone: z.string().trim().max(40).regex(/^[+0-9 ().-]*$/, "Enter a valid phone number.").optional().nullable(),
  newsletter: z.boolean(),
});

export async function PATCH(req: Request): Promise<Response> {
  const userId = await getSessionUserId(req);
  if (!userId) return fail(401, "Not signed in.");
  const body = await readBody(req, Schema);
  if (body instanceof Response) return body;
  try {
    const profile = await updateAccountProfile(userId, body);
    return Response.json({ profile });
  } catch (err) {
    if (err instanceof AccountError && err.code === "email_taken") return fail(409, err.message);
    if (err instanceof AccountError && err.code === "not_found") return fail(404, err.message);
    throw err;
  }
}
