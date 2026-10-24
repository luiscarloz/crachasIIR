"use client";

import { useState, useEffect, useCallback } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/base-path";
import { shortDate } from "@/lib/service-format";

type Area = { id: string; name: string };
type Volunteer = { id: string; name: string; area: Area | null; whatsapp?: string | null };
type Service = { id: string; date: string; turno: string; label: string; call_time: string | null };
type ScheduleRow = { id: string; volunteer: Volunteer | null; area: Area | null };
type CheckIn = {
  id: string;
  serviceId: string | null;
  isWalkin: boolean;
  checkedInAt: string;
  checkedOutAt: string | null;
  volunteer: Volunteer | null;
};

function hhmm(iso: string) {
  return new Date(iso).toLocaleTimeString("pt-BR", {
    timeZone: "America/Sao_Paulo",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function waLink(phone: string | null | undefined): string | null {
  if (!phone) return null;
  let d = phone.replace(/\D/g, "");
  if (!d) return null;
  if (d.length <= 11) d = `55${d}`;
  if (d.length < 12) return null;
  return `https://wa.me/${d}`;
}

const inputCls =
  "w-full px-3 py-2.5 border border-stone-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-stone-900 focus:border-transparent";
const labelCls = "block text-xs font-semibold uppercase tracking-wide text-stone-500 mb-1.5";

export default function CheckInPage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  const [services, setServices] = useState<Service[]>([]);
  const [serviceId, setServiceId] = useState("");
  const [schedule, setSchedule] = useState<ScheduleRow[]>([]);
  const [checkins, setCheckins] = useState<CheckIn[]>([]);

  const [areas, setAreas] = useState<Area[]>([]);
  const [walkinArea, setWalkinArea] = useState("");
  const [walkinVolunteers, setWalkinVolunteers] = useState<Volunteer[]>([]);
  const [walkinVolunteer, setWalkinVolunteer] = useState("");
  const [showWalkin, setShowWalkin] = useState(false);

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ text: "", type: "" });

  // Líder não faz check-in — manda pra escala.
  useEffect(() => {
    if (status === "authenticated" && session?.user?.role === "leader") {
      router.replace("/dashboard/escala");
    }
  }, [status, session, router]);

  const currentService = services.find((s) => s.id === serviceId);
  const checkinByVolunteer = new Map<string, CheckIn>();
  for (const ci of checkins) {
    if (ci.volunteer) checkinByVolunteer.set(ci.volunteer.id, ci);
  }
  const scheduledIds = new Set(schedule.map((r) => r.volunteer?.id).filter(Boolean) as string[]);
  const walkinCheckins = checkins.filter((ci) => ci.volunteer && !scheduledIds.has(ci.volunteer.id));
  const pendingReturns = checkins.filter((ci) => !ci.checkedOutAt).length;

  const loadServices = useCallback(async () => {
    const res = await fetch(api("/api/services"));
    if (res.ok) {
      const data: Service[] = await res.json();
      setServices(data);
    }
  }, []);

  const loadSchedule = useCallback(async () => {
    if (!serviceId) return setSchedule([]);
    const res = await fetch(api(`/api/schedule?serviceId=${serviceId}`));
    if (res.ok) setSchedule(await res.json());
  }, [serviceId]);

  const loadCheckins = useCallback(async () => {
    if (!serviceId) return setCheckins([]);
    const res = await fetch(api(`/api/checkins?serviceId=${serviceId}`));
    if (res.ok) setCheckins(await res.json());
  }, [serviceId]);

  const loadAreas = useCallback(async () => {
    const res = await fetch(api("/api/areas"));
    if (res.ok) setAreas(await res.json());
  }, []);

  useEffect(() => {
    loadServices();
    loadAreas();
  }, [loadServices, loadAreas]);

  useEffect(() => {
    if (services.length && !services.some((s) => s.id === serviceId)) {
      // escolhe o culto de hoje, senão o primeiro.
      const today = new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
      const todays = services.find((s) => s.date === today);
      setServiceId(todays?.id ?? services[0].id);
    }
  }, [services]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    loadSchedule();
    loadCheckins();
  }, [loadSchedule, loadCheckins]);

  useEffect(() => {
    if (!walkinArea) return setWalkinVolunteers([]);
    fetch(api(`/api/volunteers?areaId=${walkinArea}`))
      .then((r) => (r.ok ? r.json() : []))
      .then(setWalkinVolunteers);
    setWalkinVolunteer("");
  }, [walkinArea]);

  async function doCheckin(volunteerId: string, isWalkin = false) {
    setLoading(true);
    setMessage({ text: "", type: "" });
    const res = await fetch(api("/api/checkins"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ volunteerId, serviceId, isWalkin }),
    });
    if (res.ok) {
      setMessage({ text: "Crachá entregue.", type: "success" });
      loadCheckins();
    } else {
      const data = await res.json().catch(() => ({}));
      setMessage({ text: data.error || "Erro ao fazer check-in", type: "error" });
    }
    setLoading(false);
    return res.ok;
  }

  async function doCheckout(id: string) {
    const res = await fetch(api(`/api/checkins/${id}`), { method: "PATCH" });
    setMessage(
      res.ok
        ? { text: "Crachá devolvido.", type: "success" }
        : { text: "Erro ao registrar devolução", type: "error" }
    );
    loadCheckins();
  }

  async function handleWalkin() {
    if (!walkinVolunteer || !serviceId) return;
    const ok = await doCheckin(walkinVolunteer, true);
    if (ok) {
      setWalkinVolunteer("");
      setShowWalkin(false);
    }
  }

  function renderRow(volunteer: Volunteer, ci: CheckIn | undefined, areaName: string, walkin: boolean) {
    const wa = waLink(volunteer.whatsapp);
    return (
      <div
        key={volunteer.id}
        className="px-4 py-3 flex justify-between items-center gap-4 hover:bg-stone-50"
      >
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-medium text-stone-900">{volunteer.name}</span>
            <span className="text-xs bg-stone-100 text-stone-600 px-2 py-0.5 rounded-full">
              {areaName}
            </span>
            {walkin && (
              <span className="text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full">
                avulso
              </span>
            )}
            {wa && (
              <a
                href={wa}
                target="_blank"
                rel="noreferrer"
                className="text-xs font-semibold text-green-600 hover:text-green-700"
              >
                WhatsApp ↗
              </a>
            )}
          </div>
          {ci && (
            <p className="text-xs text-stone-500 mt-0.5">
              Retirou {hhmm(ci.checkedInAt)}
              {ci.checkedOutAt ? ` · Devolveu ${hhmm(ci.checkedOutAt)}` : ""}
            </p>
          )}
        </div>
        {!ci ? (
          <button
            onClick={() => doCheckin(volunteer.id)}
            disabled={loading || !serviceId}
            className="shrink-0 bg-stone-950 text-white px-3 py-2 rounded-xl hover:bg-stone-800 disabled:bg-stone-400 text-sm font-medium"
          >
            Entregar crachá
          </button>
        ) : ci.checkedOutAt ? (
          <span className="shrink-0 text-sm bg-green-50 text-green-700 px-3 py-1 rounded-full font-medium">
            Devolvido
          </span>
        ) : (
          <button
            onClick={() => doCheckout(ci.id)}
            className="shrink-0 bg-stone-900 text-white px-3 py-2 rounded-xl hover:bg-stone-700 text-sm font-medium"
          >
            Registrar devolução
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="bg-stone-950 text-white rounded-2xl p-6 shadow-sm">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-sm font-medium text-stone-300">
              {currentService ? `${shortDate(currentService.date)} · ${currentService.label}` : "—"}
            </p>
            <h1 className="text-3xl font-bold mt-1">Check-in de Voluntários</h1>
          </div>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-xl bg-white/10 px-5 py-3 text-center">
              <p className="text-stone-300">Para devolver</p>
              <p className="text-3xl font-bold">{pendingReturns}</p>
            </div>
            <div className="rounded-xl bg-white/10 px-5 py-3 text-center">
              <p className="text-stone-300">Retirados</p>
              <p className="text-3xl font-bold">{checkins.length}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Seleção de culto */}
      <div className="bg-white rounded-2xl shadow-sm border border-stone-200 p-6 space-y-4">
        <div>
          <label className={labelCls}>Culto</label>
          <select
            value={serviceId}
            onChange={(e) => setServiceId(e.target.value)}
            className={inputCls}
            disabled={services.length === 0}
          >
            {services.length === 0 && <option value="">Nenhum culto cadastrado</option>}
            {services.map((s) => (
              <option key={s.id} value={s.id}>
                {shortDate(s.date)} · {s.label}
              </option>
            ))}
          </select>
          {services.length === 0 && (
            <p className="mt-2 text-sm text-stone-500">
              Peça ao admin para cadastrar os cultos do mês.
            </p>
          )}
        </div>

        {message.text && (
          <div
            className={`p-3 rounded-xl text-sm font-medium ${
              message.type === "success" ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"
            }`}
          >
            {message.text}
          </div>
        )}

        {/* Avulso */}
        <div>
          <button
            type="button"
            onClick={() => setShowWalkin((v) => !v)}
            className="text-sm font-semibold text-stone-700 hover:text-stone-950"
          >
            {showWalkin ? "− Fechar" : "+ Check-in avulso (fora da escala)"}
          </button>
          {showWalkin && (
            <div className="mt-3 grid grid-cols-1 md:grid-cols-3 gap-3">
              <select value={walkinArea} onChange={(e) => setWalkinArea(e.target.value)} className={inputCls}>
                <option value="">Área</option>
                {areas.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
              <select
                value={walkinVolunteer}
                onChange={(e) => setWalkinVolunteer(e.target.value)}
                className={inputCls}
                disabled={!walkinArea}
              >
                <option value="">Voluntário</option>
                {walkinVolunteers.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name}
                  </option>
                ))}
              </select>
              <button
                onClick={handleWalkin}
                disabled={!walkinVolunteer || loading}
                className="bg-stone-950 text-white py-2.5 px-4 rounded-xl hover:bg-stone-800 disabled:bg-stone-400 font-semibold"
              >
                Entregar crachá
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Escala do culto */}
      <div className="bg-white rounded-2xl shadow-sm border border-stone-200">
        <div className="p-4 border-b border-stone-100">
          <h2 className="font-semibold text-stone-950">
            Escala
            <span className="ml-2 text-sm font-normal text-stone-500">
              ({schedule.length} escalados)
            </span>
          </h2>
        </div>
        {schedule.length === 0 ? (
          <div className="p-10 text-center text-stone-400">Ninguém escalado para este culto</div>
        ) : (
          <div className="divide-y divide-stone-100">
            {schedule
              .filter((r) => r.volunteer)
              .map((r) =>
                renderRow(
                  r.volunteer!,
                  checkinByVolunteer.get(r.volunteer!.id),
                  r.area?.name ?? r.volunteer!.area?.name ?? "—",
                  false
                )
              )}
          </div>
        )}
      </div>

      {/* Avulsos (check-in fora da escala) */}
      {walkinCheckins.length > 0 && (
        <div className="bg-white rounded-2xl shadow-sm border border-stone-200">
          <div className="p-4 border-b border-stone-100">
            <h2 className="font-semibold text-stone-950">
              Avulsos
              <span className="ml-2 text-sm font-normal text-stone-500">
                ({walkinCheckins.length})
              </span>
            </h2>
          </div>
          <div className="divide-y divide-stone-100">
            {walkinCheckins.map((ci) =>
              renderRow(ci.volunteer!, ci, ci.volunteer!.area?.name ?? "—", true)
            )}
          </div>
        </div>
      )}
    </div>
  );
}
