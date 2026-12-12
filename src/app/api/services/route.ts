import { NextResponse } from "next/server";
import { guard } from "@/lib/session-helpers";
import { supabaseRest } from "@/lib/supabase-rest";
import { serviceLabel, type Turno } from "@/lib/service-format";

type Service = {
  id: string;
  date: string;
  turno: Turno;
  label: string;
  call_time: string | null;
};

function monthRange(month: number, year: number) {
  const start = `${year}-${String(month).padStart(2, "0")}-01`;
  const endDate = new Date(Date.UTC(year, month, 0)); // último dia do mês
  const end = endDate.toISOString().slice(0, 10);
  return { start, end };
}

export async function GET(req: Request) {
  const { error } = await guard();
  if (error) return error;

  const { searchParams } = new URL(req.url);
  const now = new Date();
  const month = parseInt(searchParams.get("month") || String(now.getMonth() + 1));
  const year = parseInt(searchParams.get("year") || String(now.getFullYear()));
  const { start, end } = monthRange(month, year);

  const services = await supabaseRest<Service[]>("crachas_services", {
    query: {
      select: "id,date,turno,label,call_time",
      date: `gte.${start}`,
      and: `(date.lte.${end})`,
      order: "date.asc,turno.asc",
    },
  });

  return NextResponse.json(services);
}

export async function POST(req: Request) {
  const { error } = await guard(["admin"]);
  if (error) return error;

  const { date, turno, callTime, name } = await req.json();
  if (!date || (turno !== "manha" && turno !== "noite")) {
    return NextResponse.json({ error: "Data e turno (manha/noite) obrigatorios" }, { status: 400 });
  }

  const [service] = (await supabaseRest("crachas_services", {
    method: "POST",
    body: {
      date,
      turno,
      // Nome opcional (ex.: "Conferência", "Revival Week"); sem nome usa "Sábado · Noite".
      label: typeof name === "string" && name.trim() ? name.trim() : serviceLabel(date, turno),
      call_time: callTime || null,
    },
    query: { select: "id,date,turno,label,call_time", on_conflict: "date,turno" },
    prefer: "return=representation,resolution=merge-duplicates",
  })) as Service[];

  return NextResponse.json(service);
}
