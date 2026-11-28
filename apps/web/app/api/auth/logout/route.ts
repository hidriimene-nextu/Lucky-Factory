import { NextResponse } from "next/server";
import { bumpSessionVersion } from "@lf/db/users";
import { getSessionUserId, SESSION_COOKIE, sessionCookieOptions } from "../../../../lib/auth";

/**
 * Déconnexion : efface le cookie de session. Avec `?everywhere=1`, invalide
 * aussi toutes les sessions du compte ouvertes sur d'autres appareils.
 */
export async function POST(req: Request) {
  if (new URL(req.url).searchParams.get("everywhere") === "1") {
    const userId = await getSessionUserId(req);
    if (userId) await bumpSessionVersion(userId);
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, "", { ...sessionCookieOptions(), maxAge: 0 });
  return res;
}
