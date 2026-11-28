"use client";

import { useState, type FormEvent } from "react";
import { syncFavoritesWithAccount } from "@lf/ui/favorites/use-favorites";
import { safeNext } from "../../lib/safe-next";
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

/** Page de création de compte client. */
export default function InscriptionPage() {
  const router = useOptionalRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | undefined>();
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(undefined);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });
      if (res.ok) {
        await syncFavoritesWithAccount();
        const next = safeNext(new URLSearchParams(window.location.search).get("next"));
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
        <h1 className="mt-2 mb-6 font-display text-3xl text-denim">Create your account</h1>
        <form onSubmit={onSubmit} className="flex flex-col gap-5" noValidate>
          <Input
            label="Name"
            type="text"
            name="name"
            autoComplete="name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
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
            autoComplete="new-password"
            required
            minLength={10}
            maxLength={128}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={error}
          />
          <p className="-mt-2 px-5 text-xs text-denim/60">At least 10 characters, with a letter and a number.</p>
          <Button type="submit" loading={loading} withIcon>
            Create account
          </Button>
        </form>
        <p className="mt-6 text-center text-sm text-denim/70">
          Already have an account?{" "}
          <Link href="/connexion" className="font-semibold text-denim underline underline-offset-4">
            Log in
          </Link>
        </p>
      </Card>
    </main>
  );
}
