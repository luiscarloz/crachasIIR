import { NextResponse } from "next/server";
import { guard } from "@/lib/session-helpers";
import { supabaseRest, todayInSaoPaulo } from "@/lib/supabase-rest";

// Painel: lista de quem entrou na igreja num dia (admin e balcão).
export const dynamic = "force-dynamic";

type Entrada = { id: string; name: string; entered_at: string; date: string };

export async function GET(req: Request) {
  const { error } = await guard(["admin", "balcao"]);
  if (error) return error;

  const { searchParams } = new URL(req.url);
  const date = searchParams.get("date") || todayInSaoPaulo();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return NextResponse.json({ error: "Data inválida" }, { status: 400 });
  }

  const rows = await supabaseRest<Entrada[]>("crachas_entradas", {
    query: { select: "id,name,entered_at,date", date: `eq.${date}`, order: "entered_at.asc" },
  });

  return NextResponse.json({
    date,
    entradas: rows.map((r) => ({ id: r.id, name: r.name, enteredAt: r.entered_at })),
  });
}

// Apaga registro (trote, nome errado). Só admin.
export async function DELETE(req: Request) {
  const { error } = await guard(["admin"]);
  if (error) return error;

  const id = new URL(req.url).searchParams.get("id");
  if (!id || !/^[0-9a-f-]{36}$/i.test(id)) {
    return NextResponse.json({ error: "id inválido" }, { status: 400 });
  }

  await supabaseRest("crachas_entradas", { method: "DELETE", query: { id: `eq.${id}` } });
  return NextResponse.json({ ok: true });
}
