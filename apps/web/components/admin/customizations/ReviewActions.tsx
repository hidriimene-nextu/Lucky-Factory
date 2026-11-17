"use client";

import { useId, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@lf/ui/components/Button";

type Decision = "approve" | "reject";

/** Actions de revue d'une demande en attente : note facultative, Valider / Refuser. */
export function ReviewActions({ id }: { id: string }) {
  const router = useRouter();
  const noteId = useId();
  const [note, setNote] = useState("");
  const [pending, setPending] = useState<Decision | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function submit(decision: Decision) {
    setPending(decision);
    setError(null);
    try {
      const res = await fetch(`/api/admin/customizations/${id}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ decision, note: note.trim() ? note.trim() : undefined }),
      });
      if (!res.ok) {
        let message = "Something went wrong. Please try again.";
        try {
          const data = (await res.json()) as { error?: string };
          if (data.error) message = data.error;
        } catch {
          /* non-JSON body */
        }
        setError(message);
        return;
      }
      router.refresh();
    } catch {
      setError("Could not reach the server. Please try again.");
    } finally {
      setPending(null);
    }
  }

  return (
    <div className="mt-4 space-y-3 border-t border-argent/70 pt-4">
      <div>
        <label htmlFor={noteId} className="mb-1 block font-body text-xs uppercase tracking-[0.14em] text-denim/70">
          Note
        </label>
        <textarea
          id={noteId}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={2}
          maxLength={2000}
          disabled={pending !== null}
          className="w-full rounded-2xl border border-argent bg-ivoire/60 px-3 py-2 font-body text-sm text-denim focus:outline-none focus-visible:ring-2 focus-visible:ring-lilas-deep"
        />
      </div>
      {error && (
        <p role="alert" className="font-body text-sm text-red-700">
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          withIcon={false}
          disabled={pending !== null}
          aria-busy={pending === "approve" || undefined}
          onClick={() => submit("approve")}
        >
          Approve
        </Button>
        <Button
          size="sm"
          variant="outline"
          withIcon={false}
          disabled={pending !== null}
          aria-busy={pending === "reject" || undefined}
          onClick={() => submit("reject")}
        >
          Reject
        </Button>
      </div>
    </div>
  );
}
