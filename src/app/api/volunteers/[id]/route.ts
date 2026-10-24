import { NextResponse } from "next/server";
import { guard, areaScope, leaderWithoutArea } from "@/lib/session-helpers";
import { supabaseRest } from "@/lib/supabase-rest";

const SELECT = "id,name,whatsapp,active,area_id,memberships:crachas_volunteer_areas(area:crachas_areas(id,name))";

type Membership = { area: { id: string; name: string } | null };
type VolunteerRow = {
  id: string;
  name: string;
  whatsapp: string | null;
  active: boolean;
  area_id: string | null;
  memberships: Membership[] | null;
};

function format(row: VolunteerRow) {
  const areas = (row.memberships ?? []).map((m) => m.area).filter(Boolean);
  return { id: row.id, name: row.name, whatsapp: row.whatsapp, active: row.active, areas, area: areas[0] ?? null };
}

async function volunteerAreaIds(id: string): Promise<string[]> {
  const rows = await supabaseRest<{ area_id: string }[]>("crachas_volunteer_areas", {
    query: { select: "area_id", volunteer_id: `eq.${id}` },
  });
  return rows.map((r) => r.area_id);
}

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const { session, error } = await guard(["admin", "leader"]);
  if (error) return error;

  if (leaderWithoutArea(session))
    return NextResponse.json({ error: "Sua conta nao tem area vinculada." }, { status: 403 });

  const scope = areaScope(session);
  // Líder só edita voluntário que pertence à sua área.
  if (scope) {
    const ids = await volunteerAreaIds(params.id);
    if (!ids.includes(scope)) return NextResponse.json({ error: "Fora da sua area" }, { status: 403 });
  }

  const body = await req.json();
  const patch: Record<string, unknown> = {};
  if (typeof body.name === "string" && body.name.trim()) patch.name = body.name.trim();
  if ("whatsapp" in body) {
    const whats = body.whatsapp?.trim() ? body.whatsapp.trim() : null;
    if ((whats ?? "").replace(/\D/g, "").length < 10) {
      return NextResponse.json({ error: "WhatsApp obrigatorio (com DDD)." }, { status: 400 });
    }
    patch.whatsapp = whats;
  }

  // Alterar áreas: só admin (líder não move voluntário entre áreas).
  if (Array.isArray(body.areaIds) && !scope) {
    const areaIds: string[] = Array.from(new Set<string>(body.areaIds.filter(Boolean)));
    await supabaseRest("crachas_volunteer_areas", {
      method: "DELETE",
      query: { volunteer_id: `eq.${params.id}` },
    });
    if (areaIds.length) {
      await supabaseRest("crachas_volunteer_areas", {
        method: "POST",
        body: areaIds.map((area_id) => ({ volunteer_id: params.id, area_id })),
        prefer: "resolution=ignore-duplicates",
      });
    }
    patch.area_id = areaIds[0] ?? null;
  }

  if (Object.keys(patch).length) {
    await supabaseRest("crachas_volunteers", {
      method: "PATCH",
      body: patch,
      query: { id: `eq.${params.id}` },
    });
  }

  const [full] = await supabaseRest<VolunteerRow[]>("crachas_volunteers", {
    query: { select: SELECT, id: `eq.${params.id}`, limit: "1" },
  });
  return NextResponse.json(full ? format(full) : { ok: true });
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const { session, error } = await guard(["admin", "leader"]);
  if (error) return error;

  if (leaderWithoutArea(session))
    return NextResponse.json({ error: "Sua conta nao tem area vinculada." }, { status: 403 });

  const scope = areaScope(session);
  if (scope) {
    const ids = await volunteerAreaIds(params.id);
    if (!ids.includes(scope)) return NextResponse.json({ error: "Fora da sua area" }, { status: 403 });
  }

  await supabaseRest("crachas_volunteers", {
    method: "DELETE",
    query: { id: `eq.${params.id}` },
  }).catch(() => null);

  return NextResponse.json({ ok: true });
}
