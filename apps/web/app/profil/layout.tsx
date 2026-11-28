import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { AccountNav } from "../../components/account/AccountNav";
import { getCurrentUser } from "../../lib/auth";
import { formatDate } from "../../lib/account";
import { LogoutButton } from "./logout-button";

export const dynamic = "force-dynamic";

/** Initiales pour l'avatar (« Lucky Factory » → « LF »). */
function initials(name: string | null, email: string): string {
  const source = name?.trim() || email;
  const parts = source.split(/[\s@._-]+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase() || "LF";
}

/** Cadre commun de l'espace client : en-tête (avatar, nom, déconnexion) + menu latéral. */
export default async function AccountLayout({ children }: { children: ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/connexion?next=/profil");

  return (
    <div className="mx-auto max-w-7xl px-5 pb-24 pt-12 text-ivoire md:pt-16">
      <header className="mb-8 flex flex-wrap items-center justify-between gap-5 border-b border-ivoire/10 pb-8 md:mb-10">
        <div className="flex items-center gap-4">
          <span
            aria-hidden="true"
            className="flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-ivoire via-argent to-lilas font-display text-lg font-bold text-denim shadow-card md:h-16 md:w-16 md:text-xl"
          >
            {initials(user.name, user.email)}
          </span>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-lilas">My account</p>
            <h1 className="mt-1 font-display text-3xl font-bold italic tracking-tight md:text-4xl">
              {user.name?.trim() || user.email}
            </h1>
            <p className="mt-1 text-xs text-ivoire/55">Member since {formatDate(user.createdAt)}</p>
          </div>
        </div>
        <div className="rounded-full bg-ivoire/90">
          <LogoutButton />
        </div>
      </header>

      <div className="grid gap-8 md:grid-cols-[230px_1fr] md:gap-12">
        <aside className="md:sticky md:top-28 md:self-start">
          <AccountNav />
        </aside>
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}
