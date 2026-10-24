import { NextResponse } from "next/server";
import { guard } from "@/lib/session-helpers";
import { supabaseRest } from "@/lib/supabase-rest";
import { slugify } from "@/lib/slug";

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const { error } = await guard(["admin"]);
  if (error) return error;

  const { name } = await req.json();
  const trimmed = name?.trim();
  if (!trimmed) return NextResponse.json({ error: "Nome obrigatorio" }, { status: 400 });

  const slug = slugify(trimmed);
  if (!slug) return NextResponse.json({ error: "Nome invalido" }, { status: 400 });

  // Nao deixa renomear para um nome equivalente a OUTRA area.
  const clash = (await supabaseRest("crachas_areas", {
    query: { select: "name", slug: `eq.${slug}`, id: `neq.${params.id}`, limit: "1" },
  })) as { name: string }[];
  if (clash.length > 0) {
    return NextResponse.json(
      { error: `Ja existe a area "${clash[0].name}".` },
      { status: 409 }
    );
  }

  const updated = await supabaseRest("crachas_areas", {
    method: "PATCH",
    body: { name: trimmed, slug },
    query: { id: `eq.${params.id}`, select: "*" },
    prefer: "return=representation",
  });

  return NextResponse.json(updated);
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const { error } = await guard(["admin"]);
  if (error) return error;

  await supabaseRest("crachas_areas", {
    method: "DELETE",
    query: { id: `eq.${params.id}` },
  }).catch(() => null);

  return NextResponse.json({ ok: true });
}
