"use client";

import { useState } from "react";
import { Button } from "@lf/ui/components/Button";
import { clearLocalFavorites } from "@lf/ui/favorites/use-favorites";

/** Bouton de déconnexion : supprime le cookie de session puis renvoie vers la connexion. */
export function LogoutButton() {
  const [loading, setLoading] = useState(false);

  async function onClick() {
    setLoading(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      clearLocalFavorites();
      window.location.assign("/connexion");
    }
  }

  return (
    <Button type="button" variant="ghost" size="sm" loading={loading} onClick={onClick}>
      Log out
    </Button>
  );
}
