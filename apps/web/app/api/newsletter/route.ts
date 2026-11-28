/** POST /api/newsletter `{ email }` — inscription à la newsletter du pied de page. */
import { z } from "zod";
import { subscribeToNewsletter } from "@lf/db/newsletter";

export const runtime = "nodejs";

const Schema = z.object({ email: z.email("Enter a valid e-mail address.").max(254) });

export async function POST(req: Request): Promise<Response> {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return Response.json({ error: "Invalid request body." }, { status: 400 });
  }
  const parsed = Schema.safeParse(raw);
  if (!parsed.success) {
    return Response.json({ error: parsed.error.issues[0]?.message ?? "Enter a valid e-mail address." }, { status: 400 });
  }
  const created = await subscribeToNewsletter(parsed.data.email);
  return Response.json({ ok: true, alreadySubscribed: !created });
}
