import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionVersion, verifyUserPassword, UserError } from "@lf/db/users";
import { clearAttempts, countAttempts, recordAttempt } from "@lf/db/rate-limit";
import { clientIp, sessionSecret, setSessionCookie } from "../../../../lib/auth";

const LoginSchema = z.object({
  email: z.email("Enter a valid e-mail address.").max(254),
  password: z.string().min(1, "Password is required.").max(256),
});

/** Échecs tolérés avant blocage temporaire. */
const MAX_FAILS_PER_EMAIL = 5; // par adresse, sur 15 minutes
const MAX_FAILS_PER_IP = 20; // par adresse IP, sur 15 minutes
const WINDOW_MIN = 15;

const tooMany = () =>
  NextResponse.json(
    { error: "Too many sign-in attempts. Please wait 15 minutes and try again." },
    { status: 429, headers: { "Retry-After": String(WINDOW_MIN * 60) } },
  );

/**
 * Connexion : vérifie les identifiants et pose le cookie de session.
 * Protégée contre la force brute (échecs comptés par e-mail et par IP) ; le
 * message d'erreur ne dit jamais si l'adresse existe.
 */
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
  const parsed = LoginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input." }, { status: 400 });
  }

  const email = parsed.data.email.trim().toLowerCase();
  const ip = clientIp(req);
  if (
    (await countAttempts("login_email", email, WINDOW_MIN)) >= MAX_FAILS_PER_EMAIL ||
    (await countAttempts("login_ip", ip, WINDOW_MIN)) >= MAX_FAILS_PER_IP
  ) {
    return tooMany();
  }

  try {
    const user = await verifyUserPassword(email, parsed.data.password);
    await clearAttempts("login_email", email);
    const res = NextResponse.json({ ok: true, user: { id: user.id, email: user.email, name: user.name } });
    await setSessionCookie(res, user.id, secret, (await getSessionVersion(user.id)) ?? 0);
    return res;
  } catch (err) {
    if (err instanceof UserError && err.code === "invalid_credentials") {
      await recordAttempt("login_email", email);
      await recordAttempt("login_ip", ip);
      return NextResponse.json({ error: "Incorrect e-mail or password." }, { status: 401 });
    }
    throw err;
  }
}
