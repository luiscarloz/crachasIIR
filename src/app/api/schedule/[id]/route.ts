import { NextResponse } from "next/server";
import { guard, areaScope } from "@/lib/session-helpers";
import { supabaseRest } from "@/lib/supabase-rest";

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const { session, error } = await guard(["admin", "leader"]);
  if (error) return error;

  // Líder só remove escala da própria área.
  const scope = areaScope(session);
  if (scope) {
    const [row] = await supabaseRest<{ area_id: string | null }[]>("crachas_schedule", {
      query: { select: "area_id", id: `eq.${params.id}`, limit: "1" },
    });
    if (!row) return NextResponse.json({ error: "Nao encontrado" }, { status: 404 });
    if (row.area_id !== scope) {
      return NextResponse.json({ error: "Fora da sua area" }, { status: 403 });
    }
  }

  await supabaseRest("crachas_schedule", {
    method: "DELETE",
    query: { id: `eq.${params.id}` },
  }).catch(() => null);

  return NextResponse.json({ ok: true });
}
