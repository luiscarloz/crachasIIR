"use client";

import { useState, useEffect, useCallback } from "react";
import { useSession } from "next-auth/react";
import { api } from "@/lib/base-path";
import { shortDate } from "@/lib/service-format";
import { CopyLink } from "@/components/CopyLink";

type Area = { id: string; name: string; slug?: string | null };
type Volunteer = { id: string; name: string };
type Service = { id: string; date: string; turno: string; label: string };
type ScheduleRow = { id: string; service_id: string; volunteer: Volunteer | null };

const MONTHS = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
];

export default function EscalaPage() {
  const { data: session } = useSession();
  const isAdmin = session?.user?.role === "admin";

  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());

  const [areas, setAreas] = useState<Area[]>([]);
  const [areaId, setAreaId] = useState(""); // usado pelo admin
  const [services, setServices] = useState<Service[]>([]);
  const [volunteers, setVolunteers] = useState<Volunteer[]>([]);
  const [schedule, setSchedule] = useState<ScheduleRow[]>([]);
  const [openService, setOpenService] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  // admin precisa escolher a área; líder usa a própria (scope no servidor).
  const areaParam = isAdmin ? areaId : "";
  const ready = isAdmin ? !!areaId : true;
  const selectedArea = isAdmin
    ? areas.find((a) => a.id === areaId)
    : areas.find((a) => a.id === session?.user?.areaId);

  const loadAreas = useCallback(async () => {
    const res = await fetch(api("/api/areas"));
    if (res.ok) setAreas(await res.json());
  }, []);

  const loadServices = useCallback(async () => {
    const res = await fetch(api(`/api/services?month=${month}&year=${year}`));
    if (res.ok) setServices(await res.json());
  }, [month, year]);

  const loadVolunteers = useCallback(async () => {
    if (!ready) return setVolunteers([]);
    const q = areaParam ? `?areaId=${areaParam}` : "";
    const res = await fetch(api(`/api/volunteers${q}`));
    if (res.ok) setVolunteers(await res.json());
  }, [ready, areaParam]);

  const loadSchedule = useCallback(async () => {
    if (!ready) return setSchedule([]);
    const q = areaParam ? `?areaId=${areaParam}` : "";
    const res = await fetch(api(`/api/schedule${q}`));
    if (res.ok) setSchedule(await res.json());
  }, [ready, areaParam]);

  useEffect(() => {
    loadAreas();
  }, [loadAreas]);
  useEffect(() => {
    loadServices();
  }, [loadServices]);
  useEffect(() => {
    loadVolunteers();
    loadSchedule();
  }, [loadVolunteers, loadSchedule]);

  // rowId por "serviceId:volunteerId" pra alternar rápido.
  const key = (sid: string, vid: string) => `${sid}:${vid}`;
  const rowByKey = new Map<string, string>();
  for (const r of schedule) {
    if (r.volunteer) rowByKey.set(key(r.service_id, r.volunteer.id), r.id);
  }
  const countByService = new Map<string, number>();
  for (const r of schedule) {
    if (r.volunteer) countByService.set(r.service_id, (countByService.get(r.service_id) ?? 0) + 1);
  }

  async function toggle(serviceId: string, volunteerId: string) {
    const existingRow = rowByKey.get(key(serviceId, volunteerId));
    if (existingRow) {
      const res = await fetch(api(`/api/schedule/${existingRow}`), { method: "DELETE" });
      if (res.ok) loadSchedule();
    } else {
      const res = await fetch(api("/api/schedule"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ serviceId, volunteerId, areaId: areaParam || undefined }),
      });
      if (res.ok) loadSchedule();
      else {
        const data = await res.json().catch(() => ({}));
        setMessage(data.error || "Erro ao escalar");
      }
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <h1 className="text-2xl font-bold text-stone-900">Escala do mês</h1>
        <div className="flex gap-2">
          <select
            value={month}
            onChange={(e) => setMonth(Number(e.target.value))}
            className="px-3 py-2 border border-stone-300 rounded-lg"
          >
            {MONTHS.map((m, i) => (
              <option key={i} value={i + 1}>
                {m}
              </option>
            ))}
          </select>
          <select
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            className="px-3 py-2 border border-stone-300 rounded-lg"
          >
            {[2025, 2026, 2027].map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>
      </div>

      {isAdmin && (
        <div className="bg-white rounded-2xl shadow-sm border border-stone-200 p-4">
          <label className="block text-xs font-semibold uppercase tracking-wide text-stone-500 mb-1.5">
            Área
          </label>
          <select
            value={areaId}
            onChange={(e) => setAreaId(e.target.value)}
            className="w-full px-3 py-2.5 border border-stone-300 rounded-xl bg-white"
          >
            <option value="">Selecione a área</option>
            {areas.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {selectedArea?.slug && (
        <p className="text-sm">
          <CopyLink path={`/escala/${selectedArea.slug}`} label="Link público desta área:" />
        </p>
      )}

      {message && (
        <div className="bg-red-50 text-red-700 p-3 rounded-xl text-sm font-medium">{message}</div>
      )}

      {!ready ? (
        <div className="p-10 text-center text-stone-400 bg-white rounded-2xl border border-stone-200">
          Selecione uma área para montar a escala.
        </div>
      ) : services.length === 0 ? (
        <div className="p-10 text-center text-stone-400 bg-white rounded-2xl border border-stone-200">
          Nenhum culto cadastrado neste mês. Peça ao admin para criar os cultos.
        </div>
      ) : volunteers.length === 0 ? (
        <div className="p-10 text-center text-stone-400 bg-white rounded-2xl border border-stone-200">
          Nenhum voluntário cadastrado nesta área. Cadastre em “Voluntários”.
        </div>
      ) : (
        <div className="space-y-3">
          {services.map((s) => {
            const open = openService === s.id;
            const count = countByService.get(s.id) ?? 0;
            return (
              <div key={s.id} className="bg-white rounded-2xl shadow-sm border border-stone-200">
                <button
                  onClick={() => setOpenService(open ? null : s.id)}
                  className="w-full px-4 py-3 flex justify-between items-center text-left"
                >
                  <span className="font-medium text-stone-900">
                    {shortDate(s.date)} · {s.label}
                  </span>
                  <span className="text-sm text-stone-500">
                    {count} escalado(s) {open ? "▲" : "▼"}
                  </span>
                </button>
                {open && (
                  <div className="border-t border-stone-100 p-4 grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {volunteers.map((v) => {
                      const checked = rowByKey.has(key(s.id, v.id));
                      return (
                        <label
                          key={v.id}
                          className={`flex items-center gap-3 px-3 py-2 rounded-xl cursor-pointer border ${
                            checked
                              ? "border-stone-900 bg-stone-50"
                              : "border-stone-200 hover:bg-stone-50"
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggle(s.id, v.id)}
                            className="h-4 w-4 accent-stone-900"
                          />
                          <span className="text-sm text-stone-800">{v.name}</span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
