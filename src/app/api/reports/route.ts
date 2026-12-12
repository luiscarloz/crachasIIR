import { NextResponse } from "next/server";
import { guard, areaScope } from "@/lib/session-helpers";
import { supabaseRest } from "@/lib/supabase-rest";

type ReportCheckin = {
  volunteer_id: string;
  checked_in_at: string;
  service: { call_time: string | null } | null;
  volunteer: {
    id: string;
    name: string;
    area?: { id: string; name: string } | null;
  } | null;
};

/** Horário local (Brasília) "HH:MM" de um ISO timestamp. */
function localHHMM(iso: string): string {
  return new Date(iso).toLocaleTimeString("en-GB", {
    timeZone: "America/Sao_Paulo",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export async function GET(req: Request) {
  const { session, error } = await guard();
  if (error) return error;

  const { searchParams } = new URL(req.url);
  const month = parseInt(searchParams.get("month") || String(new Date().getMonth() + 1));
  const year = parseInt(searchParams.get("year") || String(new Date().getFullYear()));

  const startDate = new Date(Date.UTC(year, month - 1, 1)).toISOString().slice(0, 10);
  const endDate = new Date(Date.UTC(year, month, 0)).toISOString().slice(0, 10);

  // Líder vê só a própria área.
  const scope = areaScope(session);

  const filtered = await supabaseRest<ReportCheckin[]>("crachas_checkins", {
    query: {
      select:
        "volunteer_id,checked_in_at,service:crachas_services(call_time),volunteer:crachas_volunteers(id,name,area:crachas_areas!crachas_volunteers_area_id_fkey(id,name))",
      date: `gte.${startDate}`,
      and: `(date.lte.${endDate})`,
    },
  });

  const volunteerMap = new Map<
    string,
    { id: string; name: string; area: string; count: number; late: number }
  >();

  for (const ci of filtered) {
    const vol = ci.volunteer;
    if (!vol) continue;
    if (scope && vol.area?.id !== scope) continue;

    if (!volunteerMap.has(ci.volunteer_id)) {
      volunteerMap.set(ci.volunteer_id, {
        id: vol.id,
        name: vol.name,
        area: vol.area?.name || "Sem area",
        count: 0,
        late: 0,
      });
    }
    const entry = volunteerMap.get(ci.volunteer_id)!;
    entry.count++;
    const call = ci.service?.call_time?.slice(0, 5); // "HH:MM"
    if (call && localHHMM(ci.checked_in_at) > call) entry.late++;
  }

  const report = Array.from(volunteerMap.values()).sort((a, b) => b.count - a.count);

  // Nº máximo de cultos no mês (sáb 1 + dom 2 por padrão) — referência de frequência.
  let saturdays = 0;
  let sundays = 0;
  for (let d = 1; d <= new Date(Date.UTC(year, month, 0)).getUTCDate(); d++) {
    const dow = new Date(Date.UTC(year, month - 1, d)).getUTCDay();
    if (dow === 0) sundays++;
    if (dow === 6) saturdays++;
  }
  const maxServices = (saturdays + sundays) * 2;

  return NextResponse.json({
    report,
    summary: {
      totalCheckins: report.reduce((s, r) => s + r.count, 0),
      uniqueVolunteers: volunteerMap.size,
      totalLate: report.reduce((s, r) => s + r.late, 0),
      maxServices,
      month,
      year,
    },
  });
}
