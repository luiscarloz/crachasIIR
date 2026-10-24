import { NextResponse } from "next/server";
import { guard } from "@/lib/session-helpers";
import { supabaseRest } from "@/lib/supabase-rest";
import { slugify } from "@/lib/slug";

export async function GET() {
  const { error } = await guard();
  if (error) return error;

  const sorted = await supabaseRest("crachas_areas", {
    query: {
      select: "*",
      order: "name.asc",
    },
  });

  return NextResponse.json(sorted);
}

export async function POST(req: Request) {
  const { error } = await guard(["admin"]);
  if (error) return error;

  const { name } = await req.json();
  const trimmed = name?.trim();
  if (!trimmed) return NextResponse.json({ error: "Nome obrigatorio" }, { status: 400 });

  const slug = slugify(trimmed);
  if (!slug) return NextResponse.json({ error: "Nome invalido" }, { status: 400 });

  // Nao deixa criar area equivalente a uma existente (ex.: "APOIO" vs "Apoio").
  const existing = (await supabaseRest("crachas_areas", {
    query: { select: "name", slug: `eq.${slug}`, limit: "1" },
  })) as { name: string }[];
  if (existing.length > 0) {
    return NextResponse.json(
      { error: `Ja existe a area "${existing[0].name}".` },
      { status: 409 }
    );
  }

  const [area] = (await supabaseRest("crachas_areas", {
    method: "POST",
    body: { name: trimmed, slug },
    query: { select: "*" },
    prefer: "return=representation",
  })) as unknown[];

  return NextResponse.json(area);
}
