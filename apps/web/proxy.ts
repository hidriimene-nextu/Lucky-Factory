import { NextResponse, type NextRequest } from "next/server";
import { isAdminRequest } from "./lib/admin-auth";

const MUTATING = new Set(["POST", "PUT", "PATCH", "DELETE"]);

/**
 * Protection CSRF des API : une requête qui modifie quelque chose doit venir
 * du site lui-même. Si le navigateur indique une origine (en-tête `Origin`,
 * toujours envoyé pour ce type de requête), elle doit correspondre à l'hôte.
 * Le webhook Stripe, appelé de serveur à serveur, est exempté (il est signé).
 */
function crossSiteRejected(req: NextRequest): boolean {
  if (!MUTATING.has(req.method)) return false;
  const { pathname } = req.nextUrl;
  if (!pathname.startsWith("/api/") || pathname === "/api/stripe-webhook") return false;
  const origin = req.headers.get("origin");
  if (!origin) return false;
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? req.nextUrl.host;
  try {
    return new URL(origin).host !== host;
  } catch {
    return true;
  }
}

/** Protège les API (CSRF) et l'espace d'administration. */
export async function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;

  if (crossSiteRejected(req)) {
    return NextResponse.json({ error: "Cross-site request refused." }, { status: 403 });
  }

  const isAdminArea = pathname.startsWith("/admin") || pathname.startsWith("/api/admin");
  if (!isAdminArea) return NextResponse.next();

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
  matcher: ["/admin/:path*", "/api/admin/:path*", "/api/:path*"],
};
