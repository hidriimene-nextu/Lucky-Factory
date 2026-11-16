import { NextResponse, type NextRequest } from "next/server";
import { isAdminRequest } from "./lib/admin-auth";

/** Protège l'espace d'administration et ses API. */
export async function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;

  // Pages et route de connexion accessibles sans session.
  if (pathname === "/admin/login" || pathname === "/api/admin/login") {
    return NextResponse.next();
  }

  if (await isAdminRequest(req)) return NextResponse.next();

  if (pathname.startsWith("/api/admin")) {
    return NextResponse.json({ error: "Authentification requise." }, { status: 401 });
  }

  // Redirection vers la connexion en conservant la page demandée.
  const url = new URL("/admin/login", req.url);
  url.searchParams.set("next", pathname + search);
  return NextResponse.redirect(url, 307);
}

export const config = {
  matcher: ["/admin/:path*", "/api/admin/:path*"],
};
