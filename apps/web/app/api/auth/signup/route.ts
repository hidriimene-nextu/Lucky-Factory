import { NextResponse } from "next/server";
import { z } from "zod";
import { passwordProblem, PASSWORD_MAX } from "@lf/core/password";
import { createUser, UserError } from "@lf/db/users";
import { countAttempts, recordAttempt } from "@lf/db/rate-limit";
import { clientIp, sessionSecret, setSessionCookie } from "../../../../lib/auth";

const SignupSchema = z.object({
  name: z.string().trim().min(1, "Name is required.").max(120, "Name is too long."),
  email: z.email("Enter a valid e-mail address.").max(254),
  password: z.string().max(PASSWORD_MAX, `Your password must be at most ${PASSWORD_MAX} characters.`),
});

/** Inscriptions tolérées par adresse IP et par heure (anti création de comptes en masse). */
const MAX_SIGNUPS_PER_IP = 10;

/** Inscription : crée le compte, pose le cookie de session et connecte le client. */
export async function POST(req: Request) {
  const secret = sessionSecret();
  if (!secret) {
    return NextResponse.json({ error: "Accounts are temporarily unavailable." }, { status: 503 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
  const parsed = SignupSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input." }, { status: 400 });
  }
  const problem = passwordProblem(parsed.data.password, parsed.data.email);
  if (problem) return NextResponse.json({ error: problem }, { status: 400 });

  const ip = clientIp(req);
  if ((await countAttempts("signup_ip", ip, 60)) >= MAX_SIGNUPS_PER_IP) {
    return NextResponse.json(
      { error: "Too many accounts created from this connection. Please try again later." },
      { status: 429, headers: { "Retry-After": "3600" } },
    );
  }

  try {
    const user = await createUser(parsed.data);
    await recordAttempt("signup_ip", ip);
    const res = NextResponse.json({ ok: true, user: { id: user.id, email: user.email, name: user.name } });
    await setSessionCookie(res, user.id, secret, 0);
    return res;
  } catch (err) {
    if (err instanceof UserError && err.code === "email_taken") {
      return NextResponse.json({ error: "An account already exists with this e-mail address." }, { status: 409 });
    }
    throw err;
  }
}
