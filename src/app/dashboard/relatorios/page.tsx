"use client";

import { useState, useEffect } from "react";
import { api } from "@/lib/base-path";

type ReportEntry = {
  id: string;
  name: string;
  area: string;
  count: number;
  late: number;
};

type Summary = {
  totalCheckins: number;
  uniqueVolunteers: number;
  totalLate: number;
  maxServices: number;
  month: number;
  year: number;
};

const MONTHS = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
];

export default function RelatoriosPage() {
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [report, setReport] = useState<ReportEntry[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);

  useEffect(() => {
    fetch(api(`/api/reports?month=${month}&year=${year}`))
      .then((r) => r.json())
      .then((data) => {
        setReport(data.report ?? []);
        setSummary(data.summary ?? null);
      });
  }, [month, year]);

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900">Relatórios</h1>
        <div className="flex gap-2">
          <select
            value={month}
            onChange={(e) => setMonth(Number(e.target.value))}
            className="px-3 py-2 border border-gray-300 rounded-lg"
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
            className="px-3 py-2 border border-gray-300 rounded-lg"
          >
            {[2024, 2025, 2026, 2027].map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>
      </div>

      {summary && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white rounded-xl shadow-sm border p-6">
            <p className="text-sm text-gray-500">Check-ins</p>
            <p className="text-3xl font-bold text-gray-900 mt-1">{summary.totalCheckins}</p>
          </div>
          <div className="bg-white rounded-xl shadow-sm border p-6">
            <p className="text-sm text-gray-500">Voluntários</p>
            <p className="text-3xl font-bold text-gray-900 mt-1">{summary.uniqueVolunteers}</p>
          </div>
          <div className="bg-white rounded-xl shadow-sm border p-6">
            <p className="text-sm text-gray-500">Cultos no mês</p>
            <p className="text-3xl font-bold text-gray-900 mt-1">{summary.maxServices}</p>
          </div>
          <div className="bg-white rounded-xl shadow-sm border p-6">
            <p className="text-sm text-gray-500">Atrasos</p>
            <p className="text-3xl font-bold text-amber-600 mt-1">{summary.totalLate}</p>
          </div>
        </div>
      )}

      <div className="bg-white rounded-xl shadow-sm border">
        <div className="p-4 border-b">
          <h2 className="font-semibold text-gray-900">
            Ranking de voluntários — {MONTHS[month - 1]} {year}
          </h2>
        </div>
        {report.length === 0 ? (
          <div className="p-8 text-center text-gray-400">Nenhum dado para este período</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-gray-50 text-left">
                  <th className="px-4 py-3 text-sm font-medium text-gray-500">#</th>
                  <th className="px-4 py-3 text-sm font-medium text-gray-500">Nome</th>
                  <th className="px-4 py-3 text-sm font-medium text-gray-500">Área</th>
                  <th className="px-4 py-3 text-sm font-medium text-gray-500">Serviu</th>
                  <th className="px-4 py-3 text-sm font-medium text-gray-500">Atrasos</th>
                  <th className="px-4 py-3 text-sm font-medium text-gray-500">Frequência</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {report.map((entry, i) => {
                  const freq = summary ? Math.round((entry.count / summary.maxServices) * 100) : 0;
                  return (
                    <tr key={entry.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 text-sm text-gray-500">{i + 1}</td>
                      <td className="px-4 py-3 font-medium text-gray-900">{entry.name}</td>
                      <td className="px-4 py-3 text-sm text-gray-600">{entry.area}</td>
                      <td className="px-4 py-3">
                        <span className="font-semibold text-gray-900">{entry.count}</span>
                        <span className="text-sm text-gray-400"> / {summary?.maxServices}</span>
                      </td>
                      <td className="px-4 py-3">
                        {entry.late > 0 ? (
                          <span className="text-sm font-semibold text-amber-600">{entry.late}</span>
                        ) : (
                          <span className="text-sm text-gray-400">0</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="w-24 bg-gray-100 rounded-full h-2">
                            <div
                              className={`h-2 rounded-full ${
                                freq >= 75 ? "bg-green-500" : freq >= 40 ? "bg-yellow-500" : "bg-red-500"
                              }`}
                              style={{ width: `${Math.min(freq, 100)}%` }}
                            />
                          </div>
                          <span className="text-sm text-gray-600">{freq}%</span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
