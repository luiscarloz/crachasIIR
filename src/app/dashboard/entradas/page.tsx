"use client";

import { useCallback, useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { api } from "@/lib/base-path";

type Entrada = { id: string; name: string; enteredAt: string };

function todaySP() {
  return new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
}

function hora(iso: string) {
  return new Date(iso).toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "America/Sao_Paulo",
  });
}

function shiftDate(date: string, delta: number) {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
}

export default function EntradasPage() {
  const { data: session } = useSession();
  const isAdmin = session?.user?.role === "admin";
  const [date, setDate] = useState(todaySP());
  const [rows, setRows] = useState<Entrada[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    const res = await fetch(api(`/api/entradas?date=${date}`));
    if (res.ok) {
      const data = await res.json();
      setRows(data.entradas);
    } else {
      setRows([]);
      setError("Não foi possível carregar.");
    }
    setLoading(false);
  }, [date]);

  useEffect(() => {
    load();
  }, [load]);

  // Atualiza sozinho quando está olhando o dia de hoje.
  useEffect(() => {
    if (date !== todaySP()) return;
    const t = setInterval(load, 30000);
    return () => clearInterval(t);
  }, [date, load]);

  async function remove(e: Entrada) {
    if (!confirm(`Apagar o registro de ${e.name} (${hora(e.enteredAt)})?`)) return;
    const res = await fetch(api(`/api/entradas?id=${e.id}`), { method: "DELETE" });
    if (res.ok) load();
  }

  function exportCsv() {
    const lines = ["Nome;Horario", ...rows.map((r) => `"${r.name.replace(/"/g, '""')}";${hora(r.enteredAt)}`)];
    const blob = new Blob(["﻿" + lines.join("\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `entradas-${date}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">Entradas na igreja</h1>
          <p className="text-sm text-stone-500">
            Registros feitos pelo QR code da portaria (iirbrasil.com.br/entrada).
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setDate(shiftDate(date, -1))}
            className="px-3 py-2 rounded-lg border border-stone-300 bg-white text-stone-700 hover:bg-stone-100 text-sm"
          >
            ←
          </button>
          <input
            type="date"
            value={date}
            onChange={(e) => e.target.value && setDate(e.target.value)}
            className="px-3 py-2 rounded-lg border border-stone-300 bg-white text-sm"
          />
          <button
            onClick={() => setDate(shiftDate(date, 1))}
            className="px-3 py-2 rounded-lg border border-stone-300 bg-white text-stone-700 hover:bg-stone-100 text-sm"
          >
            →
          </button>
          <button
            onClick={exportCsv}
            disabled={rows.length === 0}
            className="px-3 py-2 rounded-lg bg-stone-950 text-white text-sm disabled:opacity-40"
          >
            Exportar CSV
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-stone-200">
        <div className="px-5 py-3 border-b border-stone-100 text-sm text-stone-500">
          {loading ? "Carregando…" : `${rows.length} ${rows.length === 1 ? "entrada" : "entradas"}`}
        </div>
        {error ? (
          <p className="p-10 text-center text-red-600">{error}</p>
        ) : !loading && rows.length === 0 ? (
          <p className="p-10 text-center text-stone-400">Ninguém registrou entrada neste dia.</p>
        ) : (
          <ul className="divide-y divide-stone-100">
            {rows.map((r) => (
              <li key={r.id} className="px-5 py-3 flex items-center gap-4">
                <span className="w-14 font-semibold tabular-nums text-stone-900">{hora(r.enteredAt)}</span>
                <span className="flex-1 text-stone-800">{r.name}</span>
                {isAdmin && (
                  <button
                    onClick={() => remove(r)}
                    className="text-xs text-stone-400 hover:text-red-600"
                  >
                    Apagar
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
