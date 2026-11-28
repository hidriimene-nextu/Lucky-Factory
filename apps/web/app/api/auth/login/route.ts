import { NextResponse } from "next/server";
import { z } from "zod";
import { verifyUserPassword, UserError } from "@lf/db/users";
import { createSessionToken, SESSION_COOKIE, SESSION_TTL } from "../../../../lib/auth";

const cookieOptions = () => ({
  httpOnly: true,
  sameSite: "lax" as const,
  path: "/",
  secure: process.env.NODE_ENV === "production",
});

const LoginSchema = z.object({
  email: z.email("Enter a valid e-mail address."),
  password: z.string().min(1, "Password is required."),
});

/** Connexion : vérifie les identifiants et pose le cookie de session. */
export async function POST(req: Request) {
  const secret = process.env.SESSION_SECRET || process.env.ADMIN_PASSWORD;
  if (!secret) {
    return NextResponse.json({ error: "Accounts are not configured on this server." }, { status: 503 });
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

  try {
    const user = await verifyUserPassword(parsed.data.email, parsed.data.password);
    const res = NextResponse.json({ ok: true, user: { id: user.id, email: user.email, name: user.name } });
    res.cookies.set(SESSION_COOKIE, await createSessionToken(user.id, secret), {
      ...cookieOptions(),
      maxAge: SESSION_TTL,
    });
    return res;
  } catch (err) {
    if (err instanceof UserError && err.code === "invalid_credentials") {
      return NextResponse.json({ error: "Incorrect e-mail or password." }, { status: 401 });
    }
    throw err;
  }
}
