import { NextResponse } from "next/server";
import { ADMIN_COOKIE, ADMIN_SESSION_TTL, checkPassword, createSessionToken } from "../../../../lib/admin-auth";

// Options communes du cookie de session.
const cookieOptions = () => ({
  httpOnly: true,
  sameSite: "lax" as const,
  path: "/",
  secure: process.env.NODE_ENV === "production",
});

/** Connexion : vérifie le mot de passe et pose le cookie de session. */
export async function POST(req: Request) {
  const secret = process.env.ADMIN_PASSWORD;
  if (!secret) {
    return NextResponse.json({ error: "Espace administrateur non configuré." }, { status: 503 });
  }
  let password = "";
  try {
    const body = (await req.json()) as { password?: unknown };
    if (typeof body?.password === "string") password = body.password;
  } catch {
    // Corps invalide : traité comme un mot de passe vide.
  }
  if (!checkPassword(password)) {
    return NextResponse.json({ error: "Mot de passe incorrect." }, { status: 401 });
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.set(ADMIN_COOKIE, await createSessionToken(secret, ADMIN_SESSION_TTL), {
    ...cookieOptions(),
    maxAge: ADMIN_SESSION_TTL,
  });
  return res;
}

/** Déconnexion : efface le cookie de session. */
export async function DELETE(_req: Request) {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(ADMIN_COOKIE, "", { ...cookieOptions(), maxAge: 0 });
  return res;
}
