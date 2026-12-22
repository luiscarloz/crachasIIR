import { NextResponse } from "next/server";
import { supabaseRest } from "@/lib/supabase-rest";

// Endpoint PÚBLICO (sem login): registro de entrada na igreja.
// Usado pela página /entrada, aberta pelo QR code da portaria.
export const dynamic = "force-dynamic";

type Entrada = { id: string; name: string; entered_at: string };

// Toque duplo / reenvio: o mesmo nome dentro dessa janela não gera outra linha.
const DEDUPE_MS = 3 * 60 * 1000;

function cleanName(raw: unknown): string {
  if (typeof raw !== "string") return "";
  return raw.replace(/\s+/g, " ").trim().slice(0, 80);
}

export async function POST(req: Request) {
  let body: { name?: unknown; website?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Requisição inválida" }, { status: 400 });
  }

  // Honeypot: campo invisível que só robô preenche. Finge sucesso.
  if (typeof body.website === "string" && body.website.trim()) {
    return NextResponse.json({ ok: true, name: "", enteredAt: new Date().toISOString() });
  }

  const name = cleanName(body.name);
  if (name.length < 2) {
    return NextResponse.json({ error: "Digite seu nome" }, { status: 400 });
  }

  const since = new Date(Date.now() - DEDUPE_MS).toISOString();
  const [recent] = await supabaseRest<Entrada[]>("crachas_entradas", {
    query: {
      select: "id,name,entered_at",
      name: `ilike.${name.replace(/[%_*]/g, "")}`,
      entered_at: `gte.${since}`,
      order: "entered_at.desc",
      limit: "1",
    },
  });
  if (recent) {
    return NextResponse.json({ ok: true, name: recent.name, enteredAt: recent.entered_at });
  }

  const [row] = await supabaseRest<Entrada[]>("crachas_entradas", {
    method: "POST",
    body: { name },
    prefer: "return=representation",
  });

  return NextResponse.json({ ok: true, name: row.name, enteredAt: row.entered_at }, { status: 201 });
}
