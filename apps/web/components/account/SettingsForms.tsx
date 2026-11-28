"use client";

import { useState, type FormEvent } from "react";
import { clearLocalFavorites } from "@lf/ui/favorites/use-favorites";
import { Field, FormMessage, SubmitButton, Toggle } from "./fields";

async function call(url: string, method: string, body: unknown): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch(url, { method, headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    return res.ok ? { ok: true } : { ok: false, error: data.error ?? "Something went wrong. Please try again." };
  } catch {
    return { ok: false, error: "Network error. Please try again." };
  }
}

type Msg = { kind: "success" | "error"; text: string } | null;

/** Informations personnelles + préférences de communication. */
export function ProfileForm({ initial }: { initial: { name: string; email: string; phone: string; newsletter: boolean } }) {
  const [v, setV] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<Msg>(null);
  const dirty = JSON.stringify(v) !== JSON.stringify(saved);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    const r = await call("/api/account/profile", "PATCH", { ...v, phone: v.phone || null });
    setBusy(false);
    if (r.ok) {
      setSaved(v);
      setMsg({ kind: "success", text: "Your details have been updated." });
    } else setMsg({ kind: "error", text: r.error! });
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5" noValidate>
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Name" autoComplete="name" required value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} />
        <Field label="E-mail" type="email" autoComplete="email" required value={v.email} onChange={(e) => setV({ ...v, email: e.target.value })} hint="Used to sign in and for your order confirmations." />
        <Field label="Phone (optional)" type="tel" autoComplete="tel" value={v.phone} onChange={(e) => setV({ ...v, phone: e.target.value })} />
      </div>
      <div className="rounded-2xl border border-ivoire/10 bg-nuit/30 p-4">
        <Toggle
          label="Newsletter"
          description="New drops, limited editions and behind the scenes of the workshop. No spam, unsubscribe anytime."
          checked={v.newsletter}
          onChange={(n) => setV({ ...v, newsletter: n })}
        />
      </div>
      {msg && <FormMessage kind={msg.kind}>{msg.text}</FormMessage>}
      <div>
        <SubmitButton loading={busy} disabled={!dirty}>
          Save changes
        </SubmitButton>
      </div>
    </form>
  );
}

/** Changement de mot de passe. */
export function PasswordForm() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<Msg>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setMsg(null);
    if (next.length < 10) return setMsg({ kind: "error", text: "Your new password must be at least 10 characters." });
    if (!/[A-Za-z]/.test(next) || !/[0-9]/.test(next)) {
      return setMsg({ kind: "error", text: "Your new password must contain at least one letter and one number." });
    }
    if (next !== confirm) return setMsg({ kind: "error", text: "The two new passwords don't match." });
    setBusy(true);
    const r = await call("/api/account/password", "POST", { currentPassword: current, newPassword: next });
    setBusy(false);
    if (r.ok) {
      setCurrent("");
      setNext("");
      setConfirm("");
      setMsg({ kind: "success", text: "Your password has been changed." });
    } else setMsg({ kind: "error", text: r.error! });
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5" noValidate>
      <div className="grid gap-4 md:grid-cols-3">
        <Field label="Current password" type="password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} />
        <Field label="New password" type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} hint="At least 10 characters, with a letter and a number. Other devices will be signed out." />
        <Field label="Confirm new password" type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
      </div>
      {msg && <FormMessage kind={msg.kind}>{msg.text}</FormMessage>}
      <div>
        <SubmitButton loading={busy} disabled={!current || !next || !confirm}>
          Update password
        </SubmitButton>
      </div>
    </form>
  );
}

/** Suppression du compte (confirmation par mot de passe). */
export function DeleteAccount() {
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const r = await call("/api/account", "DELETE", { password });
    setBusy(false);
    if (r.ok) {
      clearLocalFavorites();
      window.location.assign("/?compte=supprime");
    } else setError(r.error!);
  }

  if (!open) {
    return (
      <SubmitButton type="button" variant="ghost" onClick={() => setOpen(true)} className="!border-red-400/40 !text-red-200 hover:!bg-red-500/10">
        Delete my account
      </SubmitButton>
    );
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4 rounded-2xl border border-red-400/30 bg-red-500/[0.06] p-5" noValidate>
      <p className="text-sm text-ivoire/80">
        This permanently deletes your account, your saved addresses and your favourites. Your past orders are kept
        for accounting purposes but will no longer be linked to you. <strong>This cannot be undone.</strong>
      </p>
      <Field label="Confirm with your password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
      {error && <FormMessage kind="error">{error}</FormMessage>}
      <div className="flex flex-wrap gap-3">
        <SubmitButton variant="danger" loading={busy} disabled={!password}>
          Permanently delete
        </SubmitButton>
        <SubmitButton type="button" variant="ghost" onClick={() => setOpen(false)}>
          Cancel
        </SubmitButton>
      </div>
    </form>
  );
}

/** Déconnexion de tous les appareils (invalide toutes les sessions du compte). */
export function SignOutEverywhere() {
  const [busy, setBusy] = useState(false);
  async function onClick() {
    if (!window.confirm("Sign out of Lucky Factory on all your devices, including this one?")) return;
    setBusy(true);
    try {
      await fetch("/api/auth/logout?everywhere=1", { method: "POST" });
    } finally {
      clearLocalFavorites();
      window.location.assign("/connexion");
    }
  }
  return (
    <SubmitButton type="button" variant="ghost" loading={busy} onClick={onClick}>
      Sign out of all devices
    </SubmitButton>
  );
}
