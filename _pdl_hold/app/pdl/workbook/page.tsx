"use client";

import { useState, useEffect, useRef } from "react";
import { api } from "@/lib/base-path";
import {
  INTRO, SECTIONS, SCALE, SECTION_REFLECTIONS, MAP_INFO, PLANO, PACTO, WEEKS, PRAYER,
  sectionSubtotal, totalScore, classifySection, type Exercise,
} from "@/lib/workbook";

type Answers = Record<string, unknown>;
const DRAFT_KEY = "pdl_workbook_draft_v1";

const card = "bg-white rounded-2xl shadow-sm border border-stone-200 p-5";
const label = "block text-sm font-semibold text-stone-700 mb-1.5";
const field =
  "w-full px-3 py-2.5 border border-stone-300 rounded-xl bg-white text-[16px] focus:outline-none focus:ring-2 focus:ring-stone-900";

export default function WorkbookPage() {
  const [answers, setAnswers] = useState<Answers>({});
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const loaded = useRef(false);

  // restaura rascunho
  useEffect(() => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (raw) setAnswers(JSON.parse(raw));
    } catch {}
    loaded.current = true;
  }, []);

  // autosave
  useEffect(() => {
    if (!loaded.current) return;
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(answers));
    } catch {}
  }, [answers]);

  const get = (id: string) => (answers[id] ?? "") as string | number;
  const set = (id: string, v: unknown) => setAnswers((a) => ({ ...a, [id]: v }));

  const getCell = (exId: string, r: number, c: number) => {
    const rows = answers[exId] as string[][] | undefined;
    return rows?.[r]?.[c] ?? "";
  };
  const setCell = (exId: string, r: number, c: number, cols: number, v: string) =>
    setAnswers((a) => {
      const rows = ((a[exId] as string[][]) ?? []).map((row) => [...row]);
      while (rows.length <= r) rows.push(Array(cols).fill(""));
      rows[r][c] = v;
      return { ...a, [exId]: rows };
    });

  const total = totalScore(answers);

  async function submit() {
    setSending(true);
    setError("");
    const res = await fetch(api("/api/pdl"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: get("p_name"), area: get("p_area"), answers }),
    });
    setSending(false);
    if (res.ok) {
      setSent(true);
      try { localStorage.removeItem(DRAFT_KEY); } catch {}
      window.scrollTo(0, 0);
    } else {
      setError("Não foi possível enviar. Verifique a conexão e tente de novo.");
    }
  }

  if (sent) {
    return (
      <div className="min-h-screen bg-[#f4f1ea] flex items-center justify-center p-6">
        <div className={`${card} max-w-md text-center`}>
          <h1 className="text-2xl font-bold text-stone-900 mb-2">Respostas enviadas 🙏</h1>
          <p className="text-stone-600">
            Obrigado por sua honestidade diante do espelho. Suas respostas foram registradas e
            compartilhadas com a liderança.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f4f1ea] pb-28">
      {/* Cabeçalho */}
      <header className="bg-stone-950 text-white">
        <div className="max-w-2xl mx-auto px-5 py-8">
          <p className="text-xs uppercase tracking-widest text-stone-400">
            PDL · Workbook de diagnóstico
          </p>
          <h1 className="text-2xl font-bold mt-1">{INTRO.title}</h1>
          <p className="mt-2 text-sm text-stone-300 italic">{INTRO.verse}</p>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-6 space-y-5">
        {/* Como usar */}
        <section className={card}>
          <h2 className="font-bold text-stone-900 mb-2">Como usar este workbook</h2>
          <p className="text-sm text-stone-600">{INTRO.howTo}</p>
          <div className="mt-3 rounded-xl bg-stone-100 p-3 text-sm text-stone-700 font-medium">
            {INTRO.commitment}
          </div>
          <ol className="mt-3 list-decimal pl-5 space-y-1 text-sm text-stone-600">
            {INTRO.steps.map((s, i) => <li key={i}>{s}</li>)}
          </ol>
          <p className="mt-3 text-xs text-stone-500">{INTRO.tip}</p>
        </section>

        {/* Dados do participante */}
        <section className={card}>
          <h2 className="font-bold text-stone-900 mb-3">Dados do participante</h2>
          <div className="space-y-3">
            <div><label className={label}>Nome</label><input className={field} value={get("p_name")} onChange={(e) => set("p_name", e.target.value)} /></div>
            <div><label className={label}>Área que lidera</label><input className={field} value={get("p_area")} onChange={(e) => set("p_area", e.target.value)} /></div>
            <div><label className={label}>Data de início</label><input className={field} value={get("p_start")} onChange={(e) => set("p_start", e.target.value)} placeholder="dd/mm/aaaa" /></div>
            <div><label className={label}>Meu acompanhante</label><input className={field} value={get("p_mentor")} onChange={(e) => set("p_mentor", e.target.value)} /></div>
          </div>
        </section>

        {/* Escala */}
        <div className="text-center text-xs text-stone-500">
          Escala: 1 Nunca · 2 Raramente · 3 Às vezes · 4 Frequentemente · 5 Sempre
        </div>

        {/* Seções */}
        {SECTIONS.map((s) => {
          const subtotal = sectionSubtotal(answers, s.n);
          return (
            <section key={s.n} className={card}>
              <div className="flex items-baseline justify-between gap-3">
                <h2 className="font-bold text-stone-900 text-lg">{s.n}. {s.title}</h2>
                <span className="text-xs text-stone-400 shrink-0">{subtotal}/20</span>
              </div>
              <p className="text-xs font-medium text-stone-500 mt-0.5">Leitura: {s.reading}</p>
              <p className="mt-3 text-sm text-stone-700 bg-stone-50 rounded-xl p-3">{s.idea}</p>

              {/* Afirmações (1-5) */}
              <div className="mt-4 space-y-3">
                {s.affirmations.map((af) => (
                  <div key={af.id}>
                    <p className="text-sm text-stone-800 mb-1.5">{af.text}</p>
                    <div className="grid grid-cols-5 gap-1.5">
                      {[1, 2, 3, 4, 5].map((v) => {
                        const on = Number(get(af.id)) === v;
                        return (
                          <button
                            key={v}
                            type="button"
                            onClick={() => set(af.id, v)}
                            className={`py-2 rounded-xl text-sm font-semibold border transition-colors ${
                              on ? "bg-stone-950 text-white border-stone-950" : "bg-white text-stone-600 border-stone-300"
                            }`}
                            aria-label={`${v} - ${SCALE[v - 1]}`}
                          >
                            {v}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>

              {/* Perguntas de diagnóstico */}
              <div className="mt-4 space-y-3">
                {s.questions.map((q, i) => (
                  <div key={i}>
                    <label className={label}>{q}</label>
                    <textarea className={field} rows={3} value={get(`s${s.n}q${i + 1}`)} onChange={(e) => set(`s${s.n}q${i + 1}`, e.target.value)} />
                  </div>
                ))}
              </div>

              {/* Exercício */}
              <ExerciseBlock ex={s.exercise} exId={`s${s.n}ex`} getCell={getCell} setCell={setCell} />

              {/* Reflexões padrão */}
              <div className="mt-4 space-y-3">
                {SECTION_REFLECTIONS.map((r) => {
                  const id = `s${s.n}_${r.suffix}`;
                  return (
                    <div key={id}>
                      <label className={label}>{r.label}</label>
                      {r.kind === "open" ? (
                        <textarea className={field} rows={2} value={get(id)} onChange={(e) => set(id, e.target.value)} />
                      ) : (
                        <input className={field} value={get(id)} onChange={(e) => set(id, e.target.value)} />
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}

        {/* Mapa do Espelho */}
        <section className={card}>
          <h2 className="font-bold text-stone-900 text-lg">O Mapa do Espelho</h2>
          <p className="text-xs text-stone-500 mt-1">{MAP_INFO.classify}</p>
          <div className="mt-3 divide-y divide-stone-100">
            {SECTIONS.map((s) => {
              const st = sectionSubtotal(answers, s.n);
              const cls = classifySection(st);
              const color = cls === "Força" ? "text-green-600" : cls === "Atenção" ? "text-amber-600" : "text-red-600";
              return (
                <div key={s.n} className="py-2 flex items-center justify-between text-sm">
                  <span className="text-stone-700">{s.n}. {s.title}</span>
                  <span className="shrink-0"><strong>{st}</strong> <span className={`ml-2 font-semibold ${color}`}>{cls}</span></span>
                </div>
              );
            })}
          </div>
          <div className="mt-3 rounded-xl bg-stone-950 text-white px-4 py-3 flex items-center justify-between">
            <span className="text-sm text-stone-300">Total geral</span>
            <span className="text-2xl font-bold">{total}<span className="text-sm text-stone-400">/180</span></span>
          </div>
          <div className="mt-4 space-y-3">
            {MAP_INFO.questions.map((q, i) => (
              <div key={i}>
                <label className={label}>{q}</label>
                <textarea className={field} rows={2} value={get(`map_q${i + 1}`)} onChange={(e) => set(`map_q${i + 1}`, e.target.value)} />
              </div>
            ))}
          </div>
        </section>

        {/* Plano de 30 dias */}
        <section className={card}>
          <h2 className="font-bold text-stone-900 text-lg">Plano de 30 dias</h2>
          <p className="text-sm text-stone-600 mt-1">{PLANO.intro}</p>
          <ExerciseBlock
            ex={{ title: "", columns: PLANO.columns, rows: PLANO.rows }}
            exId="plano"
            getCell={getCell}
            setCell={setCell}
          />
        </section>

        {/* Pacto */}
        <section className={card}>
          <h2 className="font-bold text-stone-900 text-lg">Meu Pacto do Espelho</h2>
          <p className="text-sm text-stone-600 mt-1">{PACTO.intro}</p>
          <div className="mt-3 space-y-3">
            {PACTO.blanks.map((b) => (
              <div key={b.id}>
                <label className={label}>{b.label}</label>
                {"short" in b && b.short ? (
                  <input className={field} value={get(b.id)} onChange={(e) => set(b.id, e.target.value)} />
                ) : (
                  <textarea className={field} rows={2} value={get(b.id)} onChange={(e) => set(b.id, e.target.value)} />
                )}
              </div>
            ))}
            {PACTO.signatures.map((sg) => (
              <div key={sg.id}>
                <label className={label}>{sg.label}</label>
                <input className={field} value={get(sg.id)} onChange={(e) => set(sg.id, e.target.value)} />
              </div>
            ))}
          </div>
        </section>

        {/* Acompanhamento semanal */}
        {WEEKS.map((w) => (
          <section key={w.id} className={card}>
            <h2 className="font-bold text-stone-900">{w.title}</h2>
            <div className="mt-3 space-y-3">
              {w.questions.map((q, i) => (
                <div key={i}>
                  <label className={label}>{q}</label>
                  <textarea className={field} rows={2} value={get(`${w.id}_q${i + 1}`)} onChange={(e) => set(`${w.id}_q${i + 1}`, e.target.value)} />
                </div>
              ))}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={label}>Cumprimento do plano (0 a 10)</label>
                  <input className={field} inputMode="numeric" value={get(`${w.id}_nota`)} onChange={(e) => set(`${w.id}_nota`, e.target.value)} />
                </div>
                <div>
                  <label className={label}>Como podem orar por mim</label>
                  <input className={field} value={get(`${w.id}_orar`)} onChange={(e) => set(`${w.id}_orar`, e.target.value)} />
                </div>
              </div>
            </div>
          </section>
        ))}

        {/* Oração */}
        <section className={`${card} bg-stone-950 text-white border-stone-950`}>
          <h2 className="font-bold text-lg">{PRAYER.title}</h2>
          <div className="mt-2 space-y-2 text-sm text-stone-200">
            {PRAYER.lines.map((l, i) => <p key={i}>{l}</p>)}
          </div>
          <p className="mt-4 text-center text-sm italic text-stone-400">{PRAYER.quote}</p>
        </section>

        {error && <div className="bg-red-50 text-red-700 p-3 rounded-xl text-sm font-medium">{error}</div>}
      </main>

      {/* Barra fixa de envio */}
      <div className="fixed bottom-0 inset-x-0 bg-white/95 backdrop-blur border-t border-stone-200 p-3">
        <div className="max-w-2xl mx-auto flex items-center gap-3">
          <span className="text-xs text-stone-500 flex-1">Rascunho salvo automaticamente neste aparelho.</span>
          <button
            onClick={submit}
            disabled={sending}
            className="bg-stone-950 text-white px-6 py-3 rounded-xl font-semibold hover:bg-stone-800 disabled:bg-stone-400"
          >
            {sending ? "Enviando..." : "Enviar respostas"}
          </button>
        </div>
      </div>
    </div>
  );
}

function ExerciseBlock({
  ex, exId, getCell, setCell,
}: {
  ex: Exercise;
  exId: string;
  getCell: (exId: string, r: number, c: number) => string;
  setCell: (exId: string, r: number, c: number, cols: number, v: string) => void;
}) {
  const rowCount = typeof ex.rows === "number" ? ex.rows : ex.rows.length;
  const labels = Array.isArray(ex.rows) ? ex.rows : null;
  const cols = ex.columns.length;
  const fieldCls =
    "w-full px-3 py-2 border border-stone-300 rounded-xl bg-white text-[16px] focus:outline-none focus:ring-2 focus:ring-stone-900";

  return (
    <div className="mt-4">
      {ex.title && <p className="text-sm font-bold text-stone-800 uppercase tracking-wide">Exercício · {ex.title}</p>}
      {ex.intro && <p className="text-sm text-stone-600 mt-1">{ex.intro}</p>}
      <div className="mt-2 space-y-3">
        {Array.from({ length: rowCount }).map((_, r) => (
          <div key={r} className="rounded-xl border border-stone-200 p-3 space-y-2">
            {labels && <p className="text-sm font-semibold text-stone-800">{labels[r]}</p>}
            {ex.columns.map((colName, c) => (
              <div key={c}>
                <label className="block text-xs font-medium text-stone-500 mb-1">{colName}</label>
                <input
                  className={fieldCls}
                  value={getCell(exId, r, c)}
                  onChange={(e) => setCell(exId, r, c, cols, e.target.value)}
                />
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
