import { NextResponse } from "next/server";
import { guard, areaScope } from "@/lib/session-helpers";
import { supabaseRest } from "@/lib/supabase-rest";

type MemberRow = { volunteer: { id: string; name: string; whatsapp: string | null } | null };

// Membros (voluntários) de uma área.
export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const { error } = await guard();
  if (error) return error;

  const rows = await supabaseRest<MemberRow[]>("crachas_volunteer_areas", {
    query: {
      select: "volunteer:crachas_volunteers(id,name,whatsapp)",
      area_id: `eq.${params.id}`,
    },
  });

  const members = rows
    .map((r) => r.volunteer)
    .filter(Boolean)
    .sort((a, b) => a!.name.localeCompare(b!.name, "pt-BR"));

  return NextResponse.json(members);
}

// Adiciona um voluntário existente à área.
export async function POST(req: Request, { params }: { params: { id: string } }) {
  const { session, error } = await guard(["admin", "leader"]);
  if (error) return error;

  const scope = areaScope(session);
  if (scope && scope !== params.id) {
    return NextResponse.json({ error: "Fora da sua area" }, { status: 403 });
  }

  const { volunteerId } = await req.json();
  if (!volunteerId) return NextResponse.json({ error: "volunteerId obrigatorio" }, { status: 400 });

  await supabaseRest("crachas_volunteer_areas", {
    method: "POST",
    body: { volunteer_id: volunteerId, area_id: params.id },
    prefer: "resolution=ignore-duplicates",
  }).catch(() => null);

  // Mantém a área primária do voluntário preenchida (fallback de exibição).
  const [vol] = await supabaseRest<{ area_id: string | null }[]>("crachas_volunteers", {
    query: { select: "area_id", id: `eq.${volunteerId}`, limit: "1" },
  });
  if (vol && !vol.area_id) {
    await supabaseRest("crachas_volunteers", {
      method: "PATCH",
      body: { area_id: params.id },
      query: { id: `eq.${volunteerId}` },
    });
  }

  return NextResponse.json({ ok: true });
}

// Remove um voluntário da área.
export async function DELETE(req: Request, { params }: { params: { id: string } }) {
  const { session, error } = await guard(["admin", "leader"]);
  if (error) return error;

  const scope = areaScope(session);
  if (scope && scope !== params.id) {
    return NextResponse.json({ error: "Fora da sua area" }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const volunteerId = searchParams.get("volunteerId");
  if (!volunteerId) return NextResponse.json({ error: "volunteerId obrigatorio" }, { status: 400 });

  await supabaseRest("crachas_volunteer_areas", {
    method: "DELETE",
    query: { area_id: `eq.${params.id}`, volunteer_id: `eq.${volunteerId}` },
  }).catch(() => null);

  return NextResponse.json({ ok: true });
}
