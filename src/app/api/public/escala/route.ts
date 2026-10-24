import { NextResponse } from "next/server";
import { supabaseRest } from "@/lib/supabase-rest";
import type { Turno } from "@/lib/service-format";

// Endpoint PÚBLICO (sem login): escala do mês de uma área, por slug.
// Usado pela página /escala/<slug> que o líder compartilha com o time.
export const dynamic = "force-dynamic";

type Area = { id: string; name: string; leader_name: string | null };
type Service = { id: string; date: string; turno: Turno; label: string };
type ScheduleRow = { service_id: string; volunteer: { name: string } | null };

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const slug = searchParams.get("slug");
  if (!slug) return NextResponse.json({ error: "slug obrigatorio" }, { status: 400 });

  const now = new Date();
  const month = parseInt(searchParams.get("month") || String(now.getMonth() + 1));
  const year = parseInt(searchParams.get("year") || String(now.getFullYear()));
  const start = `${year}-${String(month).padStart(2, "0")}-01`;
  const end = new Date(Date.UTC(year, month, 0)).toISOString().slice(0, 10);

  const [area] = await supabaseRest<Area[]>("crachas_areas", {
    query: { select: "id,name,leader_name", slug: `eq.${slug}`, limit: "1" },
  });
  if (!area) return NextResponse.json({ error: "Area nao encontrada" }, { status: 404 });

  const services = await supabaseRest<Service[]>("crachas_services", {
    query: {
      select: "id,date,turno,label",
      date: `gte.${start}`,
      and: `(date.lte.${end})`,
      order: "date.asc,turno.asc",
    },
  });

  const schedule = await supabaseRest<ScheduleRow[]>("crachas_schedule", {
    query: {
      select: "service_id,volunteer:crachas_volunteers(name)",
      area_id: `eq.${area.id}`,
    },
  });

  const byService = new Map<string, string[]>();
  for (const row of schedule) {
    if (!row.volunteer) continue;
    const list = byService.get(row.service_id) ?? [];
    list.push(row.volunteer.name);
    byService.set(row.service_id, list);
  }

  const result = services.map((s) => ({
    id: s.id,
    date: s.date,
    turno: s.turno,
    label: s.label,
    volunteers: (byService.get(s.id) ?? []).sort((a, b) => a.localeCompare(b, "pt-BR")),
  }));

  return NextResponse.json({
    area: { name: area.name, leader: area.leader_name },
    month,
    year,
    services: result,
  });
}
