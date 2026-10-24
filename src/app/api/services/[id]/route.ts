import { NextResponse } from "next/server";
import { guard } from "@/lib/session-helpers";
import { supabaseRest } from "@/lib/supabase-rest";

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const { error } = await guard(["admin"]);
  if (error) return error;

  const body = await req.json();
  const patch: Record<string, unknown> = {};
  if (typeof body.callTime === "string" || body.callTime === null) patch.call_time = body.callTime || null;
  if (typeof body.label === "string") patch.label = body.label;

  if (Object.keys(patch).length === 0) {
    return NextResponse.json({ error: "Nada para atualizar" }, { status: 400 });
  }

  const updated = await supabaseRest("crachas_services", {
    method: "PATCH",
    body: patch,
    query: { id: `eq.${params.id}`, select: "id,date,turno,label,call_time" },
    prefer: "return=representation",
  });

  return NextResponse.json(updated);
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const { error } = await guard(["admin"]);
  if (error) return error;

  await supabaseRest("crachas_services", {
    method: "DELETE",
    query: { id: `eq.${params.id}` },
  }).catch(() => null);

  return NextResponse.json({ ok: true });
}
