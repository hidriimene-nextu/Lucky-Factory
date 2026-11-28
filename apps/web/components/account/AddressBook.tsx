"use client";

import { useState, type FormEvent } from "react";
import { SHIPPING_COUNTRIES } from "../cart/AddressFields";
import { Field, FormMessage, SelectField, SubmitButton, Toggle } from "./fields";

/** Adresse telle que renvoyée par l'API. */
export interface AddressDto {
  id: string;
  label: string | null;
  fullName: string;
  line1: string;
  line2: string | null;
  city: string;
  postalCode: string;
  country: string;
  phone: string | null;
  isDefault: boolean;
}

type Draft = Omit<AddressDto, "id" | "isDefault"> & { isDefault: boolean };

const EMPTY: Draft = { label: "", fullName: "", line1: "", line2: "", city: "", postalCode: "", country: "FR", phone: "", isDefault: false };

const countryLabel = (code: string) => SHIPPING_COUNTRIES.find((c) => c.code === code)?.label ?? code;

async function send(url: string, method: string, body?: unknown): Promise<{ addresses?: AddressDto[]; error?: string }> {
  try {
    const res = await fetch(url, {
      method,
      headers: body ? { "content-type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = (await res.json().catch(() => ({}))) as { addresses?: AddressDto[]; error?: string };
    if (!res.ok) return { error: data.error ?? "Something went wrong. Please try again." };
    return data;
  } catch {
    return { error: "Network error. Please try again." };
  }
}

/** Carnet d'adresses : liste, ajout, modification, adresse par défaut, suppression. */
export function AddressBook({ initial, defaultName }: { initial: AddressDto[]; defaultName: string }) {
  const [addresses, setAddresses] = useState<AddressDto[]>(initial);
  const [editing, setEditing] = useState<string | "new" | null>(initial.length === 0 ? "new" : null);
  const [draft, setDraft] = useState<Draft>({ ...EMPTY, fullName: defaultName });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  function startNew() {
    setDraft({ ...EMPTY, fullName: defaultName, isDefault: addresses.length === 0 });
    setEditing("new");
    setError(null);
    setNotice(null);
  }

  function startEdit(a: AddressDto) {
    setDraft({ ...a, label: a.label ?? "", line2: a.line2 ?? "", phone: a.phone ?? "" });
    setEditing(a.id);
    setError(null);
    setNotice(null);
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const payload = { ...draft, label: draft.label || null, line2: draft.line2 || null, phone: draft.phone || null };
    const result =
      editing === "new"
        ? await send("/api/account/addresses", "POST", payload)
        : await send(`/api/account/addresses/${editing}`, "PATCH", payload);
    setBusy(false);
    if (result.error || !result.addresses) {
      setError(result.error ?? "Something went wrong.");
      return;
    }
    setAddresses(result.addresses);
    setNotice(editing === "new" ? "Address saved." : "Address updated.");
    setEditing(null);
  }

  async function act(id: string, kind: "default" | "delete") {
    if (kind === "delete" && !window.confirm("Delete this address?")) return;
    setBusy(true);
    const result =
      kind === "default"
        ? await send(`/api/account/addresses/${id}`, "PATCH", { makeDefault: true })
        : await send(`/api/account/addresses/${id}`, "DELETE");
    setBusy(false);
    if (result.addresses) {
      setAddresses(result.addresses);
      setNotice(kind === "default" ? "Default address updated." : "Address deleted.");
      if (editing === id) setEditing(null);
    } else setError(result.error ?? "Something went wrong.");
  }

  const set = <K extends keyof Draft>(k: K) => (v: Draft[K]) => setDraft((d) => ({ ...d, [k]: v }));

  return (
    <div className="flex flex-col gap-5">
      {notice && <FormMessage kind="success">{notice}</FormMessage>}
      {error && !editing && <FormMessage kind="error">{error}</FormMessage>}

      {addresses.length > 0 && (
        <ul className="grid gap-4 md:grid-cols-2">
          {addresses.map((a) => (
            <li key={a.id} className={`relative flex flex-col gap-3 rounded-3xl border p-5 ${a.isDefault ? "border-lilas/50 bg-lilas/[0.07]" : "border-ivoire/10 bg-ivoire/[0.045]"}`}>
              <div className="flex items-center justify-between gap-2">
                <p className="font-display text-base font-semibold">{a.label || "Address"}</p>
                {a.isDefault && (
                  <span className="rounded-full bg-lilas px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-denim">Default</span>
                )}
              </div>
              <address className="text-sm not-italic leading-relaxed text-ivoire/75">
                {a.fullName}
                <br />
                {a.line1}
                {a.line2 && (
                  <>
                    <br />
                    {a.line2}
                  </>
                )}
                <br />
                {a.postalCode} {a.city}
                <br />
                {countryLabel(a.country)}
                {a.phone && (
                  <>
                    <br />
                    {a.phone}
                  </>
                )}
              </address>
              <div className="mt-auto flex flex-wrap gap-2 pt-2 text-xs font-semibold">
                <button type="button" onClick={() => startEdit(a)} className="rounded-full border border-ivoire/20 px-3 py-1.5 hover:bg-ivoire/10">Edit</button>
                {!a.isDefault && (
                  <button type="button" disabled={busy} onClick={() => act(a.id, "default")} className="rounded-full border border-ivoire/20 px-3 py-1.5 hover:bg-ivoire/10">Set as default</button>
                )}
                <button type="button" disabled={busy} onClick={() => act(a.id, "delete")} className="rounded-full px-3 py-1.5 text-red-300 hover:bg-red-500/10">Delete</button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {editing ? (
        <form onSubmit={onSubmit} className="flex flex-col gap-4 rounded-3xl border border-ivoire/10 bg-ivoire/[0.045] p-5 md:p-7" noValidate>
          <h3 className="font-display text-lg font-bold">{editing === "new" ? "New address" : "Edit address"}</h3>
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Label (optional)" placeholder="Home, Work…" value={draft.label ?? ""} onChange={(e) => set("label")(e.target.value)} maxLength={40} />
            <Field label="Full name" required autoComplete="name" value={draft.fullName} onChange={(e) => set("fullName")(e.target.value)} />
            <Field label="Address" required autoComplete="address-line1" className="md:col-span-2" value={draft.line1} onChange={(e) => set("line1")(e.target.value)} />
            <Field label="Apartment, floor… (optional)" autoComplete="address-line2" className="md:col-span-2" value={draft.line2 ?? ""} onChange={(e) => set("line2")(e.target.value)} />
            <Field label="Postal code" required autoComplete="postal-code" value={draft.postalCode} onChange={(e) => set("postalCode")(e.target.value)} />
            <Field label="City" required autoComplete="address-level2" value={draft.city} onChange={(e) => set("city")(e.target.value)} />
            <SelectField label="Country" value={draft.country} onChange={(e) => set("country")(e.target.value)}>
              {SHIPPING_COUNTRIES.map((c) => (
                <option key={c.code} value={c.code} className="bg-nuit">
                  {c.label}
                </option>
              ))}
            </SelectField>
            <Field label="Phone (optional)" type="tel" autoComplete="tel" hint="Only used by the carrier for delivery." value={draft.phone ?? ""} onChange={(e) => set("phone")(e.target.value)} />
          </div>
          <Toggle label="Use as default address" description="Pre-filled automatically at checkout." checked={draft.isDefault} onChange={set("isDefault")} />
          {error && <FormMessage kind="error">{error}</FormMessage>}
          <div className="flex flex-wrap gap-3">
            <SubmitButton loading={busy}>{editing === "new" ? "Save address" : "Save changes"}</SubmitButton>
            {(addresses.length > 0 || editing !== "new") && (
              <SubmitButton type="button" variant="ghost" onClick={() => setEditing(null)}>
                Cancel
              </SubmitButton>
            )}
          </div>
        </form>
      ) : (
        <button type="button" onClick={startNew} className="flex items-center justify-center gap-2 rounded-3xl border border-dashed border-ivoire/25 p-6 text-sm font-semibold text-ivoire/80 transition-colors hover:border-lilas hover:text-ivoire">
          <span aria-hidden="true" className="text-lg">+</span> Add a new address
        </button>
      )}
    </div>
  );
}
