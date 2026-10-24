import { NextResponse } from "next/server";
import { guard, areaScope } from "@/lib/session-helpers";
import { supabaseRest } from "@/lib/supabase-rest";

type ScheduleRow = {
  id: string;
  service_id: string;
  area_id: string | null;
  volunteer: { id: string; name: string; whatsapp: string | null } | null;
  area: { id: string; name: string } | null;
};

export async function GET(req: Request) {
  const { session, error } = await guard();
  if (error) return error;

  const { searchParams } = new URL(req.url);
  const serviceId = searchParams.get("serviceId");
  const areaId = searchParams.get("areaId");

  // Líder só enxerga a própria área.
  const scope = areaScope(session);
  const effectiveArea = scope ?? areaId;

  const rows = await supabaseRest<ScheduleRow[]>("crachas_schedule", {
    query: {
      select:
        "id,service_id,area_id,volunteer:crachas_volunteers(id,name,whatsapp),area:crachas_areas(id,name)",
      ...(serviceId ? { service_id: `eq.${serviceId}` } : {}),
      ...(effectiveArea ? { area_id: `eq.${effectiveArea}` } : {}),
      order: "area_id.asc",
    },
  });

  return NextResponse.json(rows);
}

export async function POST(req: Request) {
  const { session, error } = await guard(["admin", "leader"]);
  if (error) return error;

  const { serviceId, volunteerId, areaId } = await req.json();
  if (!serviceId || !volunteerId) {
    return NextResponse.json({ error: "Culto e voluntario obrigatorios" }, { status: 400 });
  }

  // Área de contexto: líder usa a própria; admin informa qual.
  const scope = areaScope(session);
  const targetArea = scope ?? areaId;
  if (!targetArea) {
    return NextResponse.json({ error: "Area obrigatoria" }, { status: 400 });
  }

  // O voluntário precisa ser membro dessa área.
  const membership = await supabaseRest<unknown[]>("crachas_volunteer_areas", {
    query: {
      select: "area_id",
      volunteer_id: `eq.${volunteerId}`,
      area_id: `eq.${targetArea}`,
      limit: "1",
    },
  });
  if (membership.length === 0) {
    return NextResponse.json({ error: "Voluntario nao pertence a essa area" }, { status: 403 });
  }

  try {
    const [row] = (await supabaseRest("crachas_schedule", {
      method: "POST",
      body: {
        service_id: serviceId,
        volunteer_id: volunteerId,
        area_id: targetArea,
      },
      query: {
        select:
          "id,service_id,area_id,volunteer:crachas_volunteers(id,name,whatsapp),area:crachas_areas(id,name)",
      },
      prefer: "return=representation",
    })) as ScheduleRow[];
    return NextResponse.json(row);
  } catch (e) {
    // unique(service_id, volunteer_id) → já escalado.
    const msg = e instanceof Error ? e.message : "";
    if (msg.includes("duplicate") || msg.includes("23505")) {
      return NextResponse.json({ error: "Voluntario ja esta na escala deste culto" }, { status: 409 });
    }
    return NextResponse.json({ error: "Erro ao escalar" }, { status: 500 });
  }
}
