"use client";

import { useEffect, useState } from "react";
import { api, BASE_PATH } from "@/lib/base-path";

// Página pública do QR code da portaria: a pessoa digita o nome e fica
// registrado o horário de entrada (substitui o caderno de papel).

const STORAGE_KEY = "iir-entrada-nome";

function hora(iso: string) {
  return new Date(iso).toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "America/Sao_Paulo",
  });
}

export default function EntradaPage() {
  const [name, setName] = useState("");
  const [website, setWebsite] = useState(""); // honeypot
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState<{ name: string; enteredAt: string } | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) setName(saved);
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (sending) return;
    const clean = name.replace(/\s+/g, " ").trim();
    if (clean.length < 2) {
      setError("Digite seu nome.");
      return;
    }
    setSending(true);
    setError("");
    try {
      const res = await fetch(api("/api/public/entrada"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: clean, website }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Não foi possível registrar. Tente de novo.");
        return;
      }
      localStorage.setItem(STORAGE_KEY, clean);
      setDone({ name: data.name || clean, enteredAt: data.enteredAt });
    } catch {
      setError("Sem conexão. Tente de novo.");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#f4f1ea] flex flex-col">
      <header className="bg-stone-950 text-white">
        <div className="max-w-md mx-auto px-5 py-6 flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`${BASE_PATH}/iir-logo.svg`} alt="IIR" className="h-8 w-auto" />
          <div>
            <p className="text-xs uppercase tracking-wide text-stone-400">IIR Brasil</p>
            <h1 className="text-xl font-bold">Registro de entrada</h1>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-md w-full mx-auto px-5 py-8">
        {done ? (
          <div className="bg-white rounded-2xl shadow-sm border border-stone-200 p-8 text-center">
            <div className="mx-auto mb-4 w-14 h-14 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center text-3xl">
              ✓
            </div>
            <p className="text-stone-500 text-sm">Entrada registrada</p>
            <p className="text-2xl font-bold text-stone-900 mt-1">{done.name}</p>
            <p className="text-5xl font-bold text-stone-900 mt-4 tabular-nums">{hora(done.enteredAt)}</p>
            <p className="text-stone-500 mt-6">Seja bem-vindo(a)! 🙌</p>
            <button
              onClick={() => setDone(null)}
              className="mt-8 text-sm text-stone-500 underline underline-offset-4"
            >
              Registrar outra pessoa
            </button>
          </div>
        ) : (
          <form onSubmit={submit} className="bg-white rounded-2xl shadow-sm border border-stone-200 p-6 space-y-5">
            <div>
              <label htmlFor="name" className="block text-sm font-medium text-stone-700 mb-2">
                Seu nome
              </label>
              <input
                id="name"
                type="text"
                autoComplete="name"
                autoCapitalize="words"
                autoFocus
                maxLength={80}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nome e sobrenome"
                className="w-full rounded-xl border border-stone-300 px-4 py-3.5 text-lg text-stone-900 focus:outline-none focus:ring-2 focus:ring-stone-900"
              />
            </div>

            {/* honeypot — invisível pra pessoas */}
            <input
              type="text"
              name="website"
              tabIndex={-1}
              autoComplete="off"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              className="hidden"
              aria-hidden="true"
            />

            {error && <p className="text-sm text-red-600">{error}</p>}

            <button
              type="submit"
              disabled={sending}
              className="w-full rounded-xl bg-stone-950 text-white py-4 text-lg font-semibold disabled:opacity-60"
            >
              {sending ? "Registrando…" : "Registrar entrada"}
            </button>
            <p className="text-xs text-stone-400 text-center">
              O horário é registrado automaticamente.
            </p>
          </form>
        )}
      </main>
    </div>
  );
}
