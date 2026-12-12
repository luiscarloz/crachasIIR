"use client";

import { useState, useEffect, useCallback } from "react";
import { api } from "@/lib/base-path";
import { serviceLabel, shortDate, weekdayName } from "@/lib/service-format";

type Service = {
  id: string;
  date: string;
  turno: "manha" | "noite";
  label: string;
  call_time: string | null;
};

const MONTHS = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
];

const inputCls =
  "w-full px-3 py-2.5 border border-stone-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-stone-900";
const labelCls = "block text-xs font-semibold uppercase tracking-wide text-stone-500 mb-1.5";

export default function CultosPage() {
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [services, setServices] = useState<Service[]>([]);
  const [message, setMessage] = useState({ text: "", type: "" });
  const [loading, setLoading] = useState(false);

  // formulário avulso
  const [date, setDate] = useState("");
  const [turno, setTurno] = useState<"manha" | "noite">("manha");
  const [callTime, setCallTime] = useState("");
  const [name, setName] = useState("");

  const load = useCallback(async () => {
    const res = await fetch(api(`/api/services?month=${month}&year=${year}`));
    if (res.ok) setServices(await res.json());
  }, [month, year]);

  useEffect(() => {
    load();
  }, [load]);

  async function addOne(e: React.FormEvent) {
    e.preventDefault();
    if (!date) return;
    setLoading(true);
    setMessage({ text: "", type: "" });
    const res = await fetch(api("/api/services"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ date, turno, callTime: callTime || null, name }),
    });
    if (res.ok) {
      setDate("");
      setCallTime("");
      setName("");
      setMessage({ text: "Culto salvo.", type: "success" });
      load();
    } else {
      const data = await res.json().catch(() => ({}));
      setMessage({ text: data.error || "Erro ao salvar culto", type: "error" });
    }
    setLoading(false);
  }

  async function generateMonth() {
    setLoading(true);
    setMessage({ text: "", type: "" });
    const res = await fetch(api("/api/services/bulk"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ month, year }),
    });
    if (res.ok) {
      const data = await res.json();
      setMessage({
        text: `${data.count} culto(s) criado(s) para ${MONTHS[month - 1]}.`,
        type: "success",
      });
      load();
    } else {
      setMessage({ text: "Erro ao gerar o mês", type: "error" });
    }
    setLoading(false);
  }

  async function removeService(id: string) {
    if (!confirm("Excluir este culto? A escala e os check-ins vinculados também serão removidos.")) {
      return;
    }
    const res = await fetch(api(`/api/services/${id}`), { method: "DELETE" });
    if (res.ok) load();
  }

  async function renameService(s: Service) {
    const fallback = serviceLabel(s.date, s.turno);
    const current = s.label === fallback ? "" : s.label;
    const next = prompt("Nome do culto (deixe vazio para o padrão):", current);
    if (next === null) return;
    const res = await fetch(api(`/api/services/${s.id}`), {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ label: next.trim() || fallback }),
    });
    if (res.ok) load();
    else setMessage({ text: "Erro ao renomear culto", type: "error" });
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <h1 className="text-2xl font-bold text-stone-900">Cultos & Horários</h1>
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

      {message.text && (
        <div
          className={`p-3 rounded-xl text-sm font-medium ${
            message.type === "success" ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"
          }`}
        >
          {message.text}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Gerar mês */}
        <div className="bg-white rounded-2xl shadow-sm border border-stone-200 p-6">
          <h2 className="font-semibold text-stone-900 mb-2">Gerar o mês</h2>
          <p className="text-sm text-stone-500 mb-4">
            Cria automaticamente todos os sábados e domingos de {MONTHS[month - 1]} {year}, nos
            turnos manhã e noite. Cultos já existentes são mantidos.
          </p>
          <button
            onClick={generateMonth}
            disabled={loading}
            className="w-full bg-stone-950 text-white py-2.5 px-4 rounded-xl hover:bg-stone-800 disabled:bg-stone-400 font-semibold"
          >
            Gerar sábados e domingos
          </button>
        </div>

        {/* Culto avulso */}
        <div className="bg-white rounded-2xl shadow-sm border border-stone-200 p-6">
          <h2 className="font-semibold text-stone-900 mb-4">Adicionar culto avulso</h2>
          <form onSubmit={addOne} className="space-y-3">
            <div>
              <label className={labelCls}>Nome do culto (opcional)</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex.: Conferência, Revival Week"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Data</label>
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={inputCls} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>Turno</label>
                <select value={turno} onChange={(e) => setTurno(e.target.value as "manha" | "noite")} className={inputCls}>
                  <option value="manha">Manhã</option>
                  <option value="noite">Noite</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>Horário de chamada</label>
                <input type="time" value={callTime} onChange={(e) => setCallTime(e.target.value)} className={inputCls} />
              </div>
            </div>
            <button
              type="submit"
              disabled={!date || loading}
              className="w-full bg-stone-900 text-white py-2.5 px-4 rounded-xl hover:bg-stone-700 disabled:bg-stone-400 font-semibold"
            >
              Salvar culto
            </button>
          </form>
        </div>
      </div>

      {/* Lista */}
      <div className="bg-white rounded-2xl shadow-sm border border-stone-200">
        <div className="p-4 border-b border-stone-100">
          <h2 className="font-semibold text-stone-900">
            Cultos de {MONTHS[month - 1]} {year}
            <span className="ml-2 text-sm font-normal text-stone-500">({services.length})</span>
          </h2>
        </div>
        {services.length === 0 ? (
          <div className="p-10 text-center text-stone-400">Nenhum culto neste mês</div>
        ) : (
          <div className="divide-y divide-stone-100">
            {services.map((s) => (
              <div key={s.id} className="px-4 py-3 flex justify-between items-center gap-4">
                <div>
                  <span className="font-medium text-stone-900">
                    {shortDate(s.date)} · {weekdayName(s.date)}
                  </span>
                  <span className="ml-2 text-sm text-stone-600">
                    {s.turno === "manha" ? "Manhã" : "Noite"}
                    {s.call_time ? ` · chamada ${s.call_time.slice(0, 5)}` : ""}
                  </span>
                  {s.label !== serviceLabel(s.date, s.turno) && (
                    <span className="ml-2 text-xs bg-amber-50 text-amber-800 px-2 py-0.5 rounded-full font-medium">
                      {s.label}
                    </span>
                  )}
                </div>
                <div className="flex gap-3 shrink-0">
                  <button
                    onClick={() => renameService(s)}
                    className="text-sm text-stone-600 hover:text-stone-900 font-medium"
                  >
                    Renomear
                  </button>
                  <button
                    onClick={() => removeService(s.id)}
                    className="text-sm text-red-600 hover:text-red-700 font-medium"
                  >
                    Excluir
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
