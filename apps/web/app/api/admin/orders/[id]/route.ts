import { NextResponse } from "next/server";
import { z } from "zod";
import { OrderStatusSchema } from "@lf/core/schemas";
import { OrderError, updateOrderStatus } from "@lf/db/orders";
import { isAdminRequest } from "../../../../../lib/admin-auth";

const BodySchema = z.object({ status: OrderStatusSchema });

/** Change le statut d'une commande (administration). */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdminRequest(req))) {
    return NextResponse.json({ error: "Non autorisé." }, { status: 401 });
  }
  const { id } = await params;

  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return NextResponse.json({ error: "Corps de requête invalide." }, { status: 400 });
  }
  const parsed = BodySchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: "Statut invalide." }, { status: 400 });
  }

  try {
    const order = await updateOrderStatus(id, parsed.data.status);
    return NextResponse.json({ order });
  } catch (err) {
    if (err instanceof OrderError) {
      if (err.code === "not_found") return NextResponse.json({ error: err.message }, { status: 404 });
      if (err.code === "invalid_transition") return NextResponse.json({ error: err.message }, { status: 409 });
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    throw err;
  }
}
