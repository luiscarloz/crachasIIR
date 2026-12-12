"use client";

import { useState, useEffect, useCallback } from "react";
import { useSession } from "next-auth/react";
import { api } from "@/lib/base-path";

type Area = { id: string; name: string };
type Volunteer = {
  id: string;
  name: string;
  whatsapp: string | null;
  areas: Area[];
};

function waLink(phone: string | null | undefined): string | null {
  if (!phone) return null;
  let d = phone.replace(/\D/g, "");
  if (!d) return null;
  if (d.length <= 11) d = `55${d}`;
  if (d.length < 12) return null;
  return `https://wa.me/${d}`;
}

const inputCls =
  "w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-stone-900";

export default function VoluntariosPage() {
  const { data: session } = useSession();
  const isAdmin = session?.user?.role === "admin";
  const leaderAreaId = session?.user?.areaId ?? "";

  const [areas, setAreas] = useState<Area[]>([]);
  const [volunteers, setVolunteers] = useState<Volunteer[]>([]);
  const [name, setName] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [addAreas, setAddAreas] = useState<Set<string>>(new Set());
  const [filterArea, setFilterArea] = useState("");
  const [loading, setLoading] = useState(false);
  const [editing, setEditing] = useState<Volunteer | null>(null);
  const [msg, setMsg] = useState<{ text: string; type: "success" | "error" }>({ text: "", type: "success" });

  const loadAreas = useCallback(async () => {
    const res = await fetch(api("/api/areas"));
    if (res.ok) setAreas(await res.json());
  }, []);
  const loadVolunteers = useCallback(async () => {
    const res = await fetch(api("/api/volunteers"));
    if (res.ok) setVolunteers(await res.json());
  }, []);

  useEffect(() => {
    loadAreas();
    loadVolunteers();
  }, [loadAreas, loadVolunteers]);

  function toggleAdd(id: string) {
    setAddAreas((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return; // evita duplo-clique criar duplicata
    const areaIds = isAdmin ? Array.from(addAreas) : [leaderAreaId];
    if (!name.trim()) return;
    if (areaIds.filter(Boolean).length === 0) {
      setMsg({
        text: isAdmin ? "Marque ao menos uma área." : "Sua conta não tem área vinculada. Fale com o admin.",
        type: "error",
      });
      return;
    }
    setLoading(true);
    setMsg({ text: "", type: "success" });
    const res = await fetch(api("/api/volunteers"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: name.trim(), whatsapp, areaIds }),
    });
    if (res.ok) {
      setName("");
      setWhatsapp("");
      setAddAreas(new Set());
      await loadVolunteers();
      setMsg({ text: "Voluntário adicionado.", type: "success" });
    } else {
      const data = await res.json().catch(() => ({}));
      setMsg({ text: data.error || "Não foi possível adicionar.", type: "error" });
    }
    setLoading(false);
  }

  async function handleDelete(v: Volunteer) {
    if (!confirm(`Excluir ${v.name}? Os check-ins antigos continuam no histórico.`)) return;
    const res = await fetch(api(`/api/volunteers/${v.id}`), { method: "DELETE" });
    if (res.ok) loadVolunteers();
  }

  const leaderAreaName = areas.find((a) => a.id === leaderAreaId)?.name;
  const filtered = filterArea
    ? volunteers.filter((v) => v.areas.some((a) => a.id === filterArea))
    : volunteers;

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold text-gray-900">
        Voluntários
        {!isAdmin && leaderAreaName && (
          <span className="ml-2 text-base font-normal text-stone-500">· {leaderAreaName}</span>
        )}
      </h1>

      {msg.text && (
        <div
          className={`p-3 rounded-xl text-sm font-medium ${
            msg.type === "error" ? "bg-red-50 text-red-700" : "bg-green-50 text-green-700"
          }`}
        >
          {msg.text}
        </div>
      )}

      {/* Adicionar */}
      <div className="bg-white rounded-xl shadow-sm border p-6">
        <h2 className="font-semibold text-gray-900 mb-4">Adicionar voluntário</h2>
        <form onSubmit={handleAdd} className="space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input
              type="text"
              placeholder="Nome do voluntário"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={inputCls}
              required
            />
            <input
              type="tel"
              placeholder="WhatsApp (com DDD)"
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
              className={inputCls}
              required
            />
          </div>
          {isAdmin ? (
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-stone-500 mb-2">
                Áreas (pode marcar várias)
              </p>
              <div className="max-h-40 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 gap-1 border border-stone-200 rounded-xl p-2">
                {areas.map((a) => (
                  <label key={a.id} className="flex items-center gap-2 px-2 py-1 rounded hover:bg-stone-50 cursor-pointer text-sm">
                    <input
                      type="checkbox"
                      checked={addAreas.has(a.id)}
                      onChange={() => toggleAdd(a.id)}
                      className="h-4 w-4 accent-stone-900"
                    />
                    {a.name}
                  </label>
                ))}
              </div>
            </div>
          ) : (
            <div className="px-3 py-2 border border-gray-200 rounded-lg bg-stone-50 text-sm text-stone-600">
              Área: {leaderAreaName ?? "sua área"}
            </div>
          )}
          <button
            type="submit"
            disabled={loading}
            className="bg-stone-950 text-white py-2 px-6 rounded-lg hover:bg-stone-800 disabled:opacity-50 font-medium"
          >
            Adicionar
          </button>
        </form>
      </div>

      {/* Lista */}
      <div className="bg-white rounded-xl shadow-sm border">
        <div className="p-4 border-b flex justify-between items-center">
          <h2 className="font-semibold text-gray-900">
            Lista de voluntários
            <span className="ml-2 text-sm font-normal text-gray-500">({filtered.length})</span>
          </h2>
          {isAdmin && (
            <select
              value={filterArea}
              onChange={(e) => setFilterArea(e.target.value)}
              className="px-3 py-1 border border-gray-300 rounded-lg text-sm"
            >
              <option value="">Todas as áreas</option>
              {areas.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          )}
        </div>
        {filtered.length === 0 ? (
          <div className="p-8 text-center text-gray-400">Nenhum voluntário cadastrado</div>
        ) : (
          <div className="divide-y">
            {filtered.map((v) => {
              const wa = waLink(v.whatsapp);
              return (
                <div key={v.id} className="px-4 py-3 flex justify-between items-center gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium text-gray-900">{v.name}</span>
                      {v.areas.map((a) => (
                        <span key={a.id} className="text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full">
                          {a.name}
                        </span>
                      ))}
                    </div>
                    {wa && (
                      <a href={wa} target="_blank" rel="noreferrer" className="text-sm font-medium text-green-600 hover:text-green-700">
                        {v.whatsapp}
                      </a>
                    )}
                  </div>
                  <div className="flex gap-3 shrink-0">
                    <button onClick={() => setEditing(v)} className="text-sm text-stone-600 hover:text-stone-900 font-medium">
                      Editar
                    </button>
                    <button onClick={() => handleDelete(v)} className="text-sm text-red-600 hover:text-red-700 font-medium">
                      Excluir
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {editing && (
        <EditModal
          volunteer={editing}
          areas={areas}
          isAdmin={isAdmin}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            loadVolunteers();
          }}
        />
      )}
    </div>
  );
}

function EditModal({
  volunteer,
  areas,
  isAdmin,
  onClose,
  onSaved,
}: {
  volunteer: Volunteer;
  areas: Area[];
  isAdmin: boolean;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState(volunteer.name);
  const [whatsapp, setWhatsapp] = useState(volunteer.whatsapp ?? "");
  const [areaIds, setAreaIds] = useState<Set<string>>(new Set(volunteer.areas.map((a) => a.id)));
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");

  function toggle(id: string) {
    setAreaIds((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  async function save() {
    setSaving(true);
    setErr("");
    const body: Record<string, unknown> = { name, whatsapp };
    if (isAdmin) body.areaIds = Array.from(areaIds);
    const res = await fetch(api(`/api/volunteers/${volunteer.id}`), {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    setSaving(false);
    if (res.ok) {
      onSaved();
    } else {
      const data = await res.json().catch(() => ({}));
      setErr(data.error || "Não foi possível salvar.");
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl space-y-4">
        <div className="flex items-start justify-between">
          <h2 className="text-xl font-bold text-stone-950">Editar voluntário</h2>
          <button onClick={onClose} className="text-xl text-stone-500 hover:text-stone-900">×</button>
        </div>
        {err && <div className="rounded-xl bg-red-50 p-2 text-sm font-medium text-red-700">{err}</div>}
        <input value={name} onChange={(e) => setName(e.target.value)} className={inputCls} placeholder="Nome" />
        <input value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} className={inputCls} placeholder="WhatsApp (com DDD)" />
        {isAdmin && (
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-stone-500 mb-2">
              Áreas
              {areaIds.size === 0 && <span className="ml-2 normal-case text-red-600">marque ao menos uma</span>}
            </p>
            <div className="max-h-48 overflow-y-auto grid grid-cols-2 gap-1 border border-stone-200 rounded-xl p-2">
              {areas.map((a) => (
                <label key={a.id} className="flex items-center gap-2 px-2 py-1 rounded hover:bg-stone-50 cursor-pointer text-sm">
                  <input type="checkbox" checked={areaIds.has(a.id)} onChange={() => toggle(a.id)} className="h-4 w-4 accent-stone-900" />
                  {a.name}
                </label>
              ))}
            </div>
          </div>
        )}
        <div className="flex justify-end gap-3 pt-2">
          <button onClick={onClose} className="rounded-xl border border-stone-300 px-4 py-2 font-medium text-stone-700 hover:bg-stone-100">
            Cancelar
          </button>
          <button
            onClick={save}
            disabled={saving || !name.trim() || !whatsapp.trim() || (isAdmin && areaIds.size === 0)}
            className="rounded-xl bg-stone-950 px-4 py-2 font-medium text-white hover:bg-stone-800 disabled:bg-stone-400"
          >
            {saving ? "Salvando..." : "Salvar"}
          </button>
        </div>
      </div>
    </div>
  );
}
