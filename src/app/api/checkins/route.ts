import { NextResponse } from "next/server";
import { guard } from "@/lib/session-helpers";
import { supabaseRest, todayInSaoPaulo } from "@/lib/supabase-rest";

type SupabaseCheckin = {
  id: string;
  service_type: string;
  service_id: string | null;
  is_walkin: boolean;
  checked_in_at: string;
  checked_out_at: string | null;
  date: string;
  volunteer: {
    id: string;
    name: string;
    whatsapp: string | null;
    area: { id: string; name: string } | null;
  } | null;
};

function formatCheckin(row: SupabaseCheckin) {
  return {
    id: row.id,
    serviceType: row.service_type,
    serviceId: row.service_id,
    isWalkin: row.is_walkin,
    checkedInAt: row.checked_in_at,
    checkedOutAt: row.checked_out_at,
    date: row.date,
    volunteer: row.volunteer,
  };
}

const SELECT =
  "id,service_type,service_id,is_walkin,checked_in_at,checked_out_at,date,volunteer:crachas_volunteers(id,name,whatsapp,area:crachas_areas!crachas_volunteers_area_id_fkey(id,name))";

export async function GET(req: Request) {
  const { error } = await guard();
  if (error) return error;

  const { searchParams } = new URL(req.url);
  const serviceId = searchParams.get("serviceId");
  const date = searchParams.get("date");
  const serviceType = searchParams.get("serviceType");

  const result = await supabaseRest<SupabaseCheckin[]>("crachas_checkins", {
    query: {
      select: SELECT,
      ...(serviceId ? { service_id: `eq.${serviceId}` } : {}),
      ...(date ? { date: `eq.${date}` } : {}),
      ...(serviceType ? { service_type: `eq.${serviceType}` } : {}),
      order: "checked_out_at.asc.nullsfirst,checked_in_at.desc",
    },
  });

  return NextResponse.json(result.map(formatCheckin));
}

export async function POST(req: Request) {
  const { error } = await guard(["admin", "balcao"]);
  if (error) return error;

  const { volunteerId, serviceId, isWalkin } = await req.json();
  if (!volunteerId || !serviceId) {
    return NextResponse.json({ error: "Voluntario e culto obrigatorios" }, { status: 400 });
  }

  // Data do check-in = data do culto.
  const [service] = await supabaseRest<{ date: string }[]>("crachas_services", {
    query: { select: "date", id: `eq.${serviceId}`, limit: "1" },
  });
  const sessionDate = service?.date ?? todayInSaoPaulo();

  const existing = await supabaseRest<unknown[]>("crachas_checkins", {
    query: {
      select: "id",
      volunteer_id: `eq.${volunteerId}`,
      service_id: `eq.${serviceId}`,
      checked_out_at: "is.null",
      limit: "1",
    },
  });

  if (existing.length > 0) {
    return NextResponse.json({ error: "Voluntario ja esta com cracha neste culto" }, { status: 409 });
  }

  const [checkin] = await supabaseRest<SupabaseCheckin[]>("crachas_checkins", {
    method: "POST",
    body: {
      volunteer_id: volunteerId,
      service_id: serviceId,
      service_type: serviceId,
      date: sessionDate,
      is_walkin: !!isWalkin,
    },
    query: { select: SELECT },
    prefer: "return=representation",
  });

  return NextResponse.json(formatCheckin(checkin));
}
