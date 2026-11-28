import { NextResponse } from "next/server";
import { z } from "zod";
import { createUser, UserError } from "@lf/db/users";
import { createSessionToken, SESSION_COOKIE, SESSION_TTL } from "../../../../lib/auth";

const cookieOptions = () => ({
  httpOnly: true,
  sameSite: "lax" as const,
  path: "/",
  secure: process.env.NODE_ENV === "production",
});

const SignupSchema = z.object({
  name: z.string().trim().min(1, "Name is required."),
  email: z.email("Enter a valid e-mail address."),
  password: z.string().min(8, "Password must be at least 8 characters."),
});

/** Inscription : crée le compte, pose le cookie de session et connecte le client. */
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

  const parsed = SignupSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input." }, { status: 400 });
  }

  try {
    const user = await createUser(parsed.data);
    const res = NextResponse.json({ ok: true, user: { id: user.id, email: user.email, name: user.name } });
    res.cookies.set(SESSION_COOKIE, await createSessionToken(user.id, secret), {
      ...cookieOptions(),
      maxAge: SESSION_TTL,
    });
    return res;
  } catch (err) {
    if (err instanceof UserError && err.code === "email_taken") {
      return NextResponse.json({ error: "An account already exists with this e-mail address." }, { status: 409 });
    }
    throw err;
  }
}
