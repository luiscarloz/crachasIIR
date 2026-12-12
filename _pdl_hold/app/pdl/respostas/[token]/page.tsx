"use client";

import { useState, useEffect } from "react";
import { api } from "@/lib/base-path";
import {
  SECTIONS, SECTION_REFLECTIONS, MAP_INFO, PLANO, PACTO, WEEKS,
  sectionSubtotal, classifySection, type Exercise,
} from "@/lib/workbook";

type Answers = Record<string, unknown>;
type Response = {
  id: string;
  name: string | null;
  area: string | null;
  total: number | null;
  answers: Answers;
  created_at: string;
};

function val(a: Answers, id: string): string {
  const v = a[id];
  return v === undefined || v === null || v === "" ? "—" : String(v);
}

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString("pt-BR", {
    timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", year: "numeric",
  });
}

export default function PastorView({ params }: { params: { token: string } }) {
  const [responses, setResponses] = useState<Response[]>([]);
  const [status, setStatus] = useState<"loading" | "ok" | "denied">("loading");

  useEffect(() => {
    fetch(api(`/api/pdl?token=${encodeURIComponent(params.token)}`))
      .then((r) => {
        if (!r.ok) throw new Error();
        return r.json();
      })
      .then((data) => { setResponses(data); setStatus("ok"); })
      .catch(() => setStatus("denied"));
  }, [params.token]);

  if (status === "loading") {
    return <div className="min-h-screen bg-[#f4f1ea] flex items-center justify-center text-stone-500">Carregando…</div>;
  }
  if (status === "denied") {
    return (
      <div className="min-h-screen bg-[#f4f1ea] flex items-center justify-center p-6 text-center">
        <p className="text-stone-500">Link inválido ou expirado.</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f4f1ea]">
      <header className="bg-stone-950 text-white">
        <div className="max-w-3xl mx-auto px-5 py-7">
          <p className="text-xs uppercase tracking-widest text-stone-400">PDL · Respostas do workbook</p>
          <h1 className="text-2xl font-bold mt-1">O Líder Diante do Espelho</h1>
          <p className="mt-1 text-sm text-stone-300">{responses.length} resposta(s) recebida(s)</p>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-6 space-y-4">
        {responses.length === 0 && (
          <div className="bg-white rounded-2xl border border-stone-200 p-10 text-center text-stone-400">
            Nenhuma resposta ainda.
          </div>
        )}
        {responses.map((r) => (
          <ResponseCard key={r.id} r={r} />
        ))}
      </main>
    </div>
  );
}

function ResponseCard({ r }: { r: Response }) {
  const a = r.answers || {};
  const total = r.total ?? 0;
  return (
    <details className="bg-white rounded-2xl shadow-sm border border-stone-200 overflow-hidden">
      <summary className="cursor-pointer list-none px-5 py-4 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="font-bold text-stone-900 truncate">{r.name || "Sem nome"}</p>
          <p className="text-xs text-stone-500">
            {r.area || "Área não informada"} · {fmtDate(r.created_at)}
          </p>
        </div>
        <div className="shrink-0 text-right">
          <span className="text-2xl font-bold text-stone-900">{total}</span>
          <span className="text-xs text-stone-400">/180</span>
        </div>
      </summary>

      <div className="border-t border-stone-100 px-5 py-4 space-y-5 text-sm">
        {/* participante */}
        <div className="grid grid-cols-2 gap-2 text-stone-700">
          <p><span className="text-stone-400">Início:</span> {val(a, "p_start")}</p>
          <p><span className="text-stone-400">Acompanhante:</span> {val(a, "p_mentor")}</p>
        </div>

        {/* seções */}
        {SECTIONS.map((s) => {
          const st = sectionSubtotal(a, s.n);
          const cls = classifySection(st);
          const color = cls === "Força" ? "text-green-600" : cls === "Atenção" ? "text-amber-600" : "text-red-600";
          return (
            <div key={s.n} className="border-t border-stone-100 pt-4">
              <div className="flex items-baseline justify-between">
                <h3 className="font-bold text-stone-900">{s.n}. {s.title}</h3>
                <span className="text-xs shrink-0"><strong>{st}/20</strong> <span className={`font-semibold ${color}`}>{cls}</span></span>
              </div>
              <div className="mt-2 space-y-1">
                {s.affirmations.map((af, i) => (
                  <div key={af.id} className="flex justify-between gap-3 text-stone-600">
                    <span>{i + 1}. {af.text}</span>
                    <span className="font-semibold text-stone-900 shrink-0">{val(a, af.id)}</span>
                  </div>
                ))}
              </div>
              {s.questions.map((q, i) => (
                <QA key={i} q={q} ans={val(a, `s${s.n}q${i + 1}`)} />
              ))}
              <ExerciseView ex={s.exercise} exId={`s${s.n}ex`} a={a} />
              {SECTION_REFLECTIONS.map((rf) => (
                <QA key={rf.suffix} q={rf.label} ans={val(a, `s${s.n}_${rf.suffix}`)} />
              ))}
            </div>
          );
        })}

        {/* mapa */}
        <div className="border-t border-stone-100 pt-4">
          <h3 className="font-bold text-stone-900">Mapa do Espelho</h3>
          {MAP_INFO.questions.map((q, i) => <QA key={i} q={q} ans={val(a, `map_q${i + 1}`)} />)}
        </div>

        {/* plano */}
        <div className="border-t border-stone-100 pt-4">
          <h3 className="font-bold text-stone-900">Plano de 30 dias</h3>
          <ExerciseView ex={{ title: "", columns: PLANO.columns, rows: PLANO.rows }} exId="plano" a={a} />
        </div>

        {/* pacto */}
        <div className="border-t border-stone-100 pt-4">
          <h3 className="font-bold text-stone-900">Pacto do Espelho</h3>
          {PACTO.blanks.map((b) => <QA key={b.id} q={b.label} ans={val(a, b.id)} />)}
          {PACTO.signatures.map((sg) => <QA key={sg.id} q={sg.label} ans={val(a, sg.id)} />)}
        </div>

        {/* semanas */}
        <div className="border-t border-stone-100 pt-4">
          <h3 className="font-bold text-stone-900">Acompanhamento semanal</h3>
          {WEEKS.map((w) => (
            <div key={w.id} className="mt-2">
              <p className="font-semibold text-stone-700">{w.title} · nota {val(a, `${w.id}_nota`)}/10</p>
              {w.questions.map((q, i) => <QA key={i} q={q} ans={val(a, `${w.id}_q${i + 1}`)} />)}
              <QA q="Como podem orar" ans={val(a, `${w.id}_orar`)} />
            </div>
          ))}
        </div>
      </div>
    </details>
  );
}

function QA({ q, ans }: { q: string; ans: string }) {
  return (
    <div className="mt-2">
      <p className="text-stone-500">{q}</p>
      <p className="text-stone-900 whitespace-pre-wrap">{ans}</p>
    </div>
  );
}

function ExerciseView({ ex, exId, a }: { ex: Exercise; exId: string; a: Answers }) {
  const rows = (a[exId] as string[][]) || [];
  const labels = Array.isArray(ex.rows) ? ex.rows : null;
  const filled = rows
    .map((row, r) => ({ row: row || [], r }))
    .filter(({ row, r }) => (labels ? true : (row || []).some((c) => c && c.trim())));
  if (filled.length === 0) return null;
  return (
    <div className="mt-2">
      {ex.title && <p className="text-stone-500">{ex.title}</p>}
      <div className="mt-1 space-y-1">
        {filled.map(({ row, r }) => {
          const cells = ex.columns.map((col, c) => `${col}: ${row[c] || "—"}`).join(" · ");
          return (
            <p key={r} className="text-stone-800">
              {labels ? <strong>{labels[r]} — </strong> : null}{cells}
            </p>
          );
        })}
      </div>
    </div>
  );
}
