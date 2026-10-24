import { NextResponse } from "next/server";
import { guard } from "@/lib/session-helpers";
import { supabaseRest } from "@/lib/supabase-rest";
import { serviceLabel, DEFAULT_CALL_TIME, type Turno } from "@/lib/service-format";

// Gera os cultos do mês:
//   - Domingo: manhã e noite
//   - Sábado: só noite (sábado de manhã não tem culto)
//   - Última quinta do mês: Blooming (noite)
export async function POST(req: Request) {
  const { error } = await guard(["admin"]);
  if (error) return error;

  const { month, year, callTimeManha, callTimeNoite } = await req.json();
  const m = parseInt(month);
  const y = parseInt(year);
  if (!m || !y || m < 1 || m > 12) {
    return NextResponse.json({ error: "Mes e ano obrigatorios" }, { status: 400 });
  }

  const callTime: Record<Turno, string> = {
    manha: callTimeManha || DEFAULT_CALL_TIME.manha,
    noite: callTimeNoite || DEFAULT_CALL_TIME.noite,
  };

  const rows: { date: string; turno: Turno; label: string; call_time: string }[] = [];
  const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const pad = (n: number) => String(n).padStart(2, "0");
  let lastThursday = 0;
  for (let d = 1; d <= daysInMonth; d++) {
    const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
    if (dow === 4) lastThursday = d; // guarda a última quinta vista
    const date = `${y}-${pad(m)}-${pad(d)}`;
    if (dow === 0) {
      // domingo: manhã e noite
      for (const turno of ["manha", "noite"] as Turno[]) {
        rows.push({ date, turno, label: serviceLabel(date, turno), call_time: callTime[turno] });
      }
    } else if (dow === 6) {
      // sábado: só noite
      rows.push({ date, turno: "noite", label: serviceLabel(date, "noite"), call_time: callTime.noite });
    }
  }

  // Última quinta do mês: culto Blooming (noite).
  if (lastThursday) {
    const date = `${y}-${pad(m)}-${pad(lastThursday)}`;
    rows.push({ date, turno: "noite", label: "Blooming", call_time: callTime.noite });
  }

  if (rows.length === 0) {
    return NextResponse.json({ created: [], count: 0 });
  }

  // Ignora os que já existem (unique date,turno).
  const created = (await supabaseRest("crachas_services", {
    method: "POST",
    body: rows,
    query: { select: "id,date,turno,label,call_time", on_conflict: "date,turno" },
    prefer: "return=representation,resolution=ignore-duplicates",
  })) as unknown[];

  return NextResponse.json({ created, count: Array.isArray(created) ? created.length : 0 });
}
