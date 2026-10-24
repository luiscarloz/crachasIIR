"use client";

import { useState, useEffect, useCallback } from "react";
import { api, BASE_PATH } from "@/lib/base-path";
import { shortDate, weekdayName } from "@/lib/service-format";

type ServiceEscala = {
  id: string;
  date: string;
  turno: string;
  label: string;
  volunteers: string[];
};

type Payload = {
  area: { name: string; leader: string | null };
  month: number;
  year: number;
  services: ServiceEscala[];
};

const MONTHS = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
];

export default function EscalaPublicaPage({ params }: { params: { slug: string } }) {
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [data, setData] = useState<Payload | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch(api(`/api/public/escala?slug=${params.slug}&month=${month}&year=${year}`));
    if (res.ok) {
      setData(await res.json());
      setNotFound(false);
    } else {
      setNotFound(true);
      setData(null);
    }
    setLoading(false);
  }, [params.slug, month, year]);

  useEffect(() => {
    load();
  }, [load]);

  function shift(delta: number) {
    const d = new Date(year, month - 1 + delta, 1);
    setMonth(d.getMonth() + 1);
    setYear(d.getFullYear());
  }

  const withPeople = data?.services.filter((s) => s.volunteers.length > 0) ?? [];

  return (
    <div className="min-h-screen bg-[#f4f1ea]">
      <header className="bg-stone-950 text-white">
        <div className="max-w-2xl mx-auto px-4 py-6 flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`${BASE_PATH}/iir-logo.svg`} alt="IIR" className="h-8 w-auto" />
          <div>
            <p className="text-xs uppercase tracking-wide text-stone-400">Escala de voluntários</p>
            <h1 className="text-xl font-bold">{data?.area.name ?? (notFound ? "Área não encontrada" : "…")}</h1>
            {data?.area.leader && <p className="text-sm text-stone-300">Líder: {data.area.leader}</p>}
          </div>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-6 space-y-4">
        <div className="flex items-center justify-between">
          <button
            onClick={() => shift(-1)}
            className="px-3 py-1.5 rounded-lg border border-stone-300 bg-white text-stone-700 hover:bg-stone-100 text-sm"
          >
            ← Anterior
          </button>
          <span className="font-semibold text-stone-800">
            {MONTHS[month - 1]} {year}
          </span>
          <button
            onClick={() => shift(1)}
            className="px-3 py-1.5 rounded-lg border border-stone-300 bg-white text-stone-700 hover:bg-stone-100 text-sm"
          >
            Próximo →
          </button>
        </div>

        {loading ? (
          <div className="p-10 text-center text-stone-400">Carregando…</div>
        ) : notFound ? (
          <div className="p-10 text-center text-stone-400 bg-white rounded-2xl border border-stone-200">
            Essa área não existe ou o link está incorreto.
          </div>
        ) : withPeople.length === 0 ? (
          <div className="p-10 text-center text-stone-400 bg-white rounded-2xl border border-stone-200">
            Nenhuma escala publicada para este mês ainda.
          </div>
        ) : (
          withPeople.map((s) => (
            <div key={s.id} className="bg-white rounded-2xl shadow-sm border border-stone-200">
              <div className="px-4 py-3 border-b border-stone-100 flex items-center justify-between">
                <span className="font-semibold text-stone-900">
                  {weekdayName(s.date)} {shortDate(s.date)}
                </span>
                <span className="text-sm text-stone-500">{s.turno === "manha" ? "Manhã" : "Noite"}</span>
              </div>
              <ul className="divide-y divide-stone-100">
                {s.volunteers.map((name, i) => (
                  <li key={i} className="px-4 py-2.5 text-stone-800">
                    {name}
                  </li>
                ))}
              </ul>
            </div>
          ))
        )}
      </main>
    </div>
  );
}
