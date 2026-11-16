/**
 * POST /api/admin/customizations/[id] — valide ou refuse une demande de personnalisation.
 * Réservé à l'administration (cookie de session signé).
 */
import { z } from "zod";
import { CustomizationError, reviewCustomizationRequest } from "@lf/db/customizations";
import { isAdminRequest } from "../../../../../lib/admin-auth";

export const runtime = "nodejs";

const BodySchema = z.object({
  decision: z.enum(["approve", "reject"]),
  note: z.string().max(2000).optional(),
});

function error(status: number, message: string): Response {
  return Response.json({ error: message }, { status });
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  if (!(await isAdminRequest(request))) return error(401, "Non autorisé");

  const { id } = await params;

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return error(400, "Corps de requête JSON invalide");
  }
  const parsed = BodySchema.safeParse(raw);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    const where = first?.path.length ? ` (${first.path.join(".")})` : "";
    return error(400, `Requête invalide${where} : ${first?.message ?? "données incorrectes"}`);
  }

  const note = parsed.data.note?.trim() || undefined;
  try {
    const customization = await reviewCustomizationRequest(id, parsed.data.decision, note);
    return Response.json({ customization }, { status: 200 });
  } catch (err) {
    if (err instanceof CustomizationError) {
      if (err.code === "not_found") return error(404, err.message);
      if (err.code === "invalid_state") return error(409, err.message);
      return error(400, err.message);
    }
    console.error("Erreur lors de la revue d'une demande de personnalisation", err);
    return error(500, "Erreur interne du serveur");
  }
}
