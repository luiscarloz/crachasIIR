import { NextResponse } from "next/server";
import { supabaseRest } from "@/lib/supabase-rest";
import { totalScore } from "@/lib/workbook";

export const dynamic = "force-dynamic";

// Público: qualquer pessoa com o link pode enviar o workbook preenchido.
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  if (!body || typeof body.answers !== "object" || body.answers === null) {
    return NextResponse.json({ error: "Respostas invalidas" }, { status: 400 });
  }

  const answers = body.answers as Record<string, unknown>;
  const name = (body.name ?? answers.p_name ?? "").toString().trim() || null;
  const area = (body.area ?? answers.p_area ?? "").toString().trim() || null;

  const [row] = (await supabaseRest("pdl_workbook_responses", {
    method: "POST",
    body: {
      name,
      area,
      total: totalScore(answers),
      answers,
    },
    query: { select: "id" },
    prefer: "return=representation",
  })) as { id: string }[];

  return NextResponse.json({ ok: true, id: row.id });
}

// Pastor: lista todas as respostas (exige o token secreto da URL).
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const token = searchParams.get("token");
  const expected = process.env.PDL_ADMIN_TOKEN;
  if (!expected || token !== expected) {
    return NextResponse.json({ error: "Nao autorizado" }, { status: 401 });
  }

  const rows = await supabaseRest("pdl_workbook_responses", {
    query: {
      select: "id,name,area,total,answers,created_at",
      order: "created_at.desc",
    },
  });

  return NextResponse.json(rows);
}
