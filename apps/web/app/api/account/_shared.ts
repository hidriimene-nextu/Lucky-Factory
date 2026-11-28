/** Outils communs aux routes /api/account/*. */
import type { z } from "zod";

/** Réponse JSON d'erreur. */
export function fail(status: number, error: string): Response {
  return Response.json({ error }, { status });
}

/** Lit et valide le corps JSON ; renvoie une Response d'erreur 400 si invalide. */
export async function readBody<T extends z.ZodType>(req: Request, schema: T): Promise<z.infer<T> | Response> {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return fail(400, "Invalid request body.");
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) return fail(400, parsed.error.issues[0]?.message ?? "Invalid input.");
  return parsed.data;
}
