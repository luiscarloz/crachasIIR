import { NextResponse } from "next/server";
import { guard, areaScope, leaderWithoutArea } from "@/lib/session-helpers";
import { supabaseRest } from "@/lib/supabase-rest";

type Membership = { area: { id: string; name: string } | null };
type VolunteerRow = {
  id: string;
  name: string;
  whatsapp: string | null;
  active: boolean;
  area_id: string | null;
  memberships: Membership[] | null;
};

const SELECT = "id,name,whatsapp,active,area_id,memberships:crachas_volunteer_areas(area:crachas_areas(id,name))";

function format(row: VolunteerRow) {
  const areas = (row.memberships ?? []).map((m) => m.area).filter(Boolean);
  return {
    id: row.id,
    name: row.name,
    whatsapp: row.whatsapp,
    active: row.active,
    areas,
    // compat: primeira área como "area" singular (exibição em telas antigas).
    area: areas[0] ?? null,
  };
}

export async function GET(req: Request) {
  const { session, error } = await guard();
  if (error) return error;

  // Líder sem área vinculada não vê ninguém (nunca a lista toda).
  if (leaderWithoutArea(session)) return NextResponse.json([]);

  const { searchParams } = new URL(req.url);
  const areaId = searchParams.get("areaId");
  const scope = areaScope(session);
  const effectiveArea = scope ?? areaId;

  if (effectiveArea) {
    // membros da área (via junção), já com todas as áreas de cada um.
    const memberIds = await supabaseRest<{ volunteer_id: string }[]>("crachas_volunteer_areas", {
      query: { select: "volunteer_id", area_id: `eq.${effectiveArea}` },
    });
    const ids = memberIds.map((m) => m.volunteer_id);
    if (ids.length === 0) return NextResponse.json([]);
    const rows = await supabaseRest<VolunteerRow[]>("crachas_volunteers", {
      query: { select: SELECT, id: `in.(${ids.join(",")})`, active: "eq.true", order: "name.asc" },
    });
    return NextResponse.json(rows.map(format));
  }

  const rows = await supabaseRest<VolunteerRow[]>("crachas_volunteers", {
    query: { select: SELECT, active: "eq.true", order: "name.asc" },
  });
  return NextResponse.json(rows.map(format));
}

export async function POST(req: Request) {
  const { session, error } = await guard(["admin", "leader", "balcao"]);
  if (error) return error;

  if (leaderWithoutArea(session)) {
    return NextResponse.json(
      { error: "Sua conta nao tem area vinculada. Fale com o admin." },
      { status: 400 }
    );
  }

  const body = await req.json();
  const name = body.name?.trim();
  if (!name) return NextResponse.json({ error: "Nome obrigatorio" }, { status: 400 });

  let areaIds: string[] = Array.isArray(body.areaIds)
    ? body.areaIds
    : body.areaId
    ? [body.areaId]
    : [];
  areaIds = Array.from(new Set(areaIds.filter(Boolean)));

  // Líder só cadastra na própria área.
  const scope = areaScope(session);
  if (scope) areaIds = [scope];
  if (areaIds.length === 0) return NextResponse.json({ error: "Selecione ao menos uma area" }, { status: 400 });

  const digits = (s?: string | null) => (s ?? "").replace(/\D/g, "");
  const whats = body.whatsapp?.trim() ? body.whatsapp.trim() : null;

  // WhatsApp obrigatório (com DDD).
  if (digits(whats).length < 10) {
    return NextResponse.json({ error: "WhatsApp obrigatorio (com DDD)." }, { status: 400 });
  }

  // Bloqueia pessoa repetida (mesmo nome + mesmo numero) — evita duplicata
  // por duplo-clique ou recadastro.
  const sameName = (await supabaseRest<{ name: string; whatsapp: string | null }[]>(
    "crachas_volunteers",
    { query: { select: "name,whatsapp", name: `ilike.${name}`, active: "eq.true" } }
  )) as { name: string; whatsapp: string | null }[];
  const isDupe = sameName.some(
    (d) => d.name.trim().toLowerCase() === name.toLowerCase() && digits(d.whatsapp) === digits(whats)
  );
  if (isDupe) {
    return NextResponse.json(
      { error: `Ja existe um voluntario "${name}" com esse numero.` },
      { status: 409 }
    );
  }

  let volunteer: { id: string };
  try {
    [volunteer] = (await supabaseRest("crachas_volunteers", {
      method: "POST",
      body: {
        name,
        area_id: areaIds[0],
        active: true,
        whatsapp: whats,
      },
      query: { select: "id" },
      prefer: "return=representation",
    })) as { id: string }[];

    await supabaseRest("crachas_volunteer_areas", {
      method: "POST",
      body: areaIds.map((area_id) => ({ volunteer_id: volunteer.id, area_id })),
      prefer: "resolution=ignore-duplicates",
    });
  } catch (e) {
    // Mostra o motivo real na tela em vez do "Não foi possível adicionar" genérico.
    console.error("POST volunteer", e);
    return NextResponse.json({ error: `Erro ao adicionar: ${(e as Error).message}` }, { status: 500 });
  }

  const [full] = await supabaseRest<VolunteerRow[]>("crachas_volunteers", {
    query: { select: SELECT, id: `eq.${volunteer.id}`, limit: "1" },
  });
  return NextResponse.json(format(full));
}
