import { NextResponse } from "next/server";
import { SESSION_COOKIE } from "../../../../lib/auth";

const cookieOptions = () => ({
  httpOnly: true,
  sameSite: "lax" as const,
  path: "/",
  secure: process.env.NODE_ENV === "production",
});

/** Déconnexion : efface le cookie de session. */
export async function POST(_req: Request) {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, "", { ...cookieOptions(), maxAge: 0 });
  return res;
}
