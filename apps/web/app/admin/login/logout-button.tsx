"use client";

import { useState } from "react";
import { Button } from "@lf/ui/components/Button";

/** Bouton de déconnexion : supprime le cookie de session puis renvoie vers la connexion. */
export function LogoutButton() {
  const [loading, setLoading] = useState(false);

  async function onClick() {
    setLoading(true);
    try {
      await fetch("/api/admin/login", { method: "DELETE" });
    } finally {
      window.location.assign("/admin/login");
    }
  }

  return (
    <Button type="button" variant="ghost" size="sm" loading={loading} onClick={onClick}>
      Se déconnecter
    </Button>
  );
}
