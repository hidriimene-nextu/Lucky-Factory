"use client";

import { useEffect, useState, type FormEvent } from "react";
import { safeNext } from "../../lib/safe-next";
import { syncFavoritesWithAccount } from "@lf/ui/favorites/use-favorites";
import { useRouter } from "next/navigation";
import Link from "next/link";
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

/** Page de connexion client. */
export default function ConnexionPage() {
  const router = useOptionalRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | undefined>();
  const [loading, setLoading] = useState(false);
  const [reason, setReason] = useState<string | null>(null);
  const [nextPath, setNextPath] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setReason(params.get("raison"));
    const n = params.get("next");
    setNextPath(n ? safeNext(n) : null);
  }, []);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(undefined);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      if (res.ok) {
        const next = safeNext(new URLSearchParams(window.location.search).get("next"));
        await syncFavoritesWithAccount();
        if (router) {
          router.push(next);
          router.refresh();
        } else {
          window.location.assign(next);
        }
        return;
      }
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      setError(data.error ?? "Something went wrong. Please try again.");
    } catch {
      setError("Could not reach the server. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-[70vh] items-center justify-center px-5 py-16">
      <Card className="w-full max-w-sm p-8">
        <p className="font-body text-xs uppercase tracking-[0.2em] text-denim/60">Lucky Factory</p>
        <h1 className="mt-2 mb-6 font-display text-3xl text-denim">Log in</h1>
        {(reason === "creation" || reason === "panier") && (
          <p role="status" className="-mt-2 mb-5 rounded-2xl bg-lilas/30 px-4 py-3 text-sm text-denim">
            {reason === "panier"
              ? "Your design is saved! Sign in or create a free account to add it to your cart."
              : "Sign in or create a free account to keep designing: your creations are saved to it."}
          </p>
        )}
        <form onSubmit={onSubmit} className="flex flex-col gap-5" noValidate>
          <Input
            label="E-mail"
            type="email"
            name="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <Input
            label="Password"
            type="password"
            name="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={error}
          />
          <Button type="submit" loading={loading} withIcon>
            Log in
          </Button>
        </form>
        <p className="mt-6 text-center text-sm text-denim/70">
          No account yet?{" "}
          <Link
            href={`/inscription${nextPath ? `?next=${encodeURIComponent(nextPath)}${reason ? `&raison=${encodeURIComponent(reason)}` : ""}` : ""}`}
            className="font-semibold text-denim underline underline-offset-4"
          >
            Sign up
          </Link>
        </p>
      </Card>
    </main>
  );
}
