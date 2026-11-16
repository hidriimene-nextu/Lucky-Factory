"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@lf/ui/components/Button";
import { Card } from "@lf/ui/components/Card";
import { Input } from "@lf/ui/components/Input";

type Router = ReturnType<typeof useRouter>;

// Routeur optionnel : absent hors de l'App Router (ex. tests), on se rabat alors sur window.location.
function useOptionalRouter(): Router | null {
  try {
    // eslint-disable-next-line react-hooks/rules-of-hooks
    return useRouter();
  } catch {
    return null;
  }
}

// N'accepte qu'un chemin interne à l'administration pour éviter les redirections ouvertes.
function safeNext(raw: string | null): string {
  if (raw && raw.startsWith("/admin") && !raw.startsWith("//")) return raw;
  return "/admin";
}

/** Page de connexion à l'espace d'administration. */
export default function AdminLoginPage() {
  const router = useOptionalRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | undefined>();
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(undefined);
    setLoading(true);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (res.ok) {
        const next = safeNext(new URLSearchParams(window.location.search).get("next"));
        if (router) {
          router.push(next);
          router.refresh();
        } else {
          window.location.assign(next);
        }
        return;
      }
      if (res.status === 401) setError("Mot de passe incorrect.");
      else if (res.status === 503) setError("L'espace administrateur n'est pas configuré.");
      else setError("Une erreur est survenue. Veuillez réessayer.");
    } catch {
      setError("Impossible de contacter le serveur. Veuillez réessayer.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-ivoire p-6">
      <Card className="w-full max-w-sm p-8">
        <p className="font-body text-xs uppercase tracking-[0.2em] text-denim/60">Lucky Factory</p>
        <h1 className="mt-2 mb-6 font-display text-3xl text-denim">Administration</h1>
        <form onSubmit={onSubmit} className="flex flex-col gap-5" noValidate>
          <Input
            label="Mot de passe"
            type="password"
            name="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={error}
          />
          <Button type="submit" loading={loading} withIcon>
            Se connecter
          </Button>
        </form>
      </Card>
    </main>
  );
}
