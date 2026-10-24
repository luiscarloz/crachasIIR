"use client";

import { useState, useEffect, useCallback } from "react";
import { api } from "@/lib/base-path";
import { CopyLink } from "@/components/CopyLink";

type Area = { id: string; name: string; slug: string | null };
type Member = { id: string; name: string; whatsapp: string | null };
type Volunteer = { id: string; name: string; areas: { id: string; name: string }[] };

const inputCls =
  "w-full px-3 py-2.5 border border-stone-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-stone-900";

export default function AreasPage() {
  const [areas, setAreas] = useState<Area[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [members, setMembers] = useState<Member[]>([]);
  const [allVolunteers, setAllVolunteers] = useState<Volunteer[]>([]);

  const [newArea, setNewArea] = useState("");
  const [rename, setRename] = useState("");
  const [memberSearch, setMemberSearch] = useState("");
  const [newMemberName, setNewMemberName] = useState("");
  const [newMemberWhats, setNewMemberWhats] = useState("");
  const [message, setMessage] = useState({ text: "", type: "" });

  const selected = areas.find((a) => a.id === selectedId);

  const loadAreas = useCallback(async () => {
    const res = await fetch(api("/api/areas"));
    if (res.ok) setAreas(await res.json());
  }, []);

  const loadAllVolunteers = useCallback(async () => {
    const res = await fetch(api("/api/volunteers"));
    if (res.ok) setAllVolunteers(await res.json());
  }, []);

  const loadMembers = useCallback(async (areaId: string) => {
    if (!areaId) return setMembers([]);
    const res = await fetch(api(`/api/areas/${areaId}/members`));
    if (res.ok) setMembers(await res.json());
  }, []);

  useEffect(() => {
    loadAreas();
    loadAllVolunteers();
  }, [loadAreas, loadAllVolunteers]);

  useEffect(() => {
    loadMembers(selectedId);
    setRename(selected?.name ?? "");
    setMemberSearch("");
  }, [selectedId]); // eslint-disable-line react-hooks/exhaustive-deps

  async function createArea(e: React.FormEvent) {
    e.preventDefault();
    if (!newArea.trim()) return;
    const res = await fetch(api("/api/areas"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newArea.trim() }),
    });
    if (res.ok) {
      const a = await res.json();
      setNewArea("");
      setMessage({ text: "", type: "" });
      await loadAreas();
      setSelectedId(a.id);
    } else {
      const { error } = await res.json().catch(() => ({ error: "" }));
      setMessage({ text: error || "Nao foi possivel criar a area.", type: "error" });
    }
  }

  async function saveRename() {
    if (!selectedId || !rename.trim()) return;
    const res = await fetch(api(`/api/areas/${selectedId}`), {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: rename.trim() }),
    });
    if (res.ok) {
      setMessage({ text: "Área renomeada.", type: "success" });
      loadAreas();
    } else {
      const { error } = await res.json().catch(() => ({ error: "" }));
      setMessage({ text: error || "Nao foi possivel renomear a area.", type: "error" });
    }
  }

  async function deleteArea() {
    if (!selectedId) return;
    if (!confirm(`Excluir a área "${selected?.name}"? Os voluntários não são apagados, só o vínculo com a área.`))
      return;
    const res = await fetch(api(`/api/areas/${selectedId}`), { method: "DELETE" });
    if (res.ok) {
      setSelectedId("");
      loadAreas();
    }
  }

  async function addMember(volunteerId: string) {
    const res = await fetch(api(`/api/areas/${selectedId}/members`), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ volunteerId }),
    });
    if (res.ok) {
      setMemberSearch("");
      await loadMembers(selectedId);
      loadAllVolunteers();
    }
  }

  async function removeMember(volunteerId: string) {
    const res = await fetch(api(`/api/areas/${selectedId}/members?volunteerId=${volunteerId}`), {
      method: "DELETE",
    });
    if (res.ok) {
      await loadMembers(selectedId);
      loadAllVolunteers();
    }
  }

  async function createMember(e: React.FormEvent) {
    e.preventDefault();
    if (!newMemberName.trim() || !selectedId) return;
    const res = await fetch(api("/api/volunteers"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newMemberName.trim(), whatsapp: newMemberWhats, areaIds: [selectedId] }),
    });
    if (res.ok) {
      setNewMemberName("");
      setNewMemberWhats("");
      setMessage({ text: "", type: "" });
      await loadMembers(selectedId);
      loadAllVolunteers();
    } else {
      const { error } = await res.json().catch(() => ({ error: "" }));
      setMessage({ text: error || "Não foi possível adicionar o membro.", type: "error" });
    }
  }

  const memberIds = new Set(members.map((m) => m.id));
  const searchHits =
    memberSearch.trim().length >= 2
      ? allVolunteers
          .filter((v) => !memberIds.has(v.id) && v.name.toLowerCase().includes(memberSearch.toLowerCase()))
          .slice(0, 8)
      : [];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-stone-900">Áreas</h1>
      {message.text && (
        <div
          className={`p-3 rounded-xl text-sm font-medium ${
            message.type === "error" ? "bg-red-50 text-red-700" : "bg-green-50 text-green-700"
          }`}
        >
          {message.text}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Lista + criar */}
        <div className="space-y-4">
          <form onSubmit={createArea} className="bg-white rounded-2xl shadow-sm border border-stone-200 p-4 space-y-3">
            <h2 className="font-semibold text-stone-900">Nova área</h2>
            <input
              type="text"
              value={newArea}
              onChange={(e) => setNewArea(e.target.value)}
              placeholder="Nome da área"
              className={inputCls}
            />
            <button
              type="submit"
              className="w-full bg-stone-950 text-white py-2 px-4 rounded-xl hover:bg-stone-800 font-semibold"
            >
              Criar área
            </button>
          </form>

          <div className="bg-white rounded-2xl shadow-sm border border-stone-200 overflow-hidden">
            <div className="p-3 border-b border-stone-100 text-sm font-semibold text-stone-700">
              {areas.length} áreas
            </div>
            <div className="max-h-[28rem] overflow-y-auto divide-y divide-stone-100">
              {areas.map((a) => (
                <button
                  key={a.id}
                  onClick={() => setSelectedId(a.id)}
                  className={`w-full text-left px-4 py-2.5 text-sm ${
                    a.id === selectedId ? "bg-stone-950 text-white" : "text-stone-700 hover:bg-stone-50"
                  }`}
                >
                  {a.name}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Detalhe da área */}
        <div className="md:col-span-2 space-y-4">
          {!selected ? (
            <div className="p-10 text-center text-stone-400 bg-white rounded-2xl border border-stone-200">
              Selecione uma área para editar.
            </div>
          ) : (
            <>
              <div className="bg-white rounded-2xl shadow-sm border border-stone-200 p-5 space-y-3">
                <label className="block text-xs font-semibold uppercase tracking-wide text-stone-500">
                  Nome da área
                </label>
                <div className="flex gap-2">
                  <input value={rename} onChange={(e) => setRename(e.target.value)} className={inputCls} />
                  <button
                    onClick={saveRename}
                    className="shrink-0 bg-stone-900 text-white px-4 rounded-xl hover:bg-stone-700 font-semibold"
                  >
                    Salvar
                  </button>
                </div>
                <div className="flex items-center justify-between pt-1">
                  {selected.slug ? (
                    <span className="text-sm">
                      <CopyLink path={`/escala/${selected.slug}`} label="Link público:" />
                    </span>
                  ) : (
                    <span />
                  )}
                  <button onClick={deleteArea} className="text-sm text-red-600 hover:text-red-700 font-medium">
                    Excluir área
                  </button>
                </div>
              </div>

              {/* Membros */}
              <div className="bg-white rounded-2xl shadow-sm border border-stone-200">
                <div className="p-4 border-b border-stone-100 flex items-center justify-between">
                  <h2 className="font-semibold text-stone-900">
                    Integrantes <span className="text-sm font-normal text-stone-500">({members.length})</span>
                  </h2>
                </div>

                {/* adicionar existente */}
                <div className="p-4 border-b border-stone-100 space-y-3">
                  <div className="relative">
                    <input
                      value={memberSearch}
                      onChange={(e) => setMemberSearch(e.target.value)}
                      placeholder="Buscar voluntário já cadastrado para adicionar…"
                      className={inputCls}
                    />
                    {searchHits.length > 0 && (
                      <div className="absolute z-10 mt-1 w-full bg-white border border-stone-200 rounded-xl shadow-lg overflow-hidden">
                        {searchHits.map((v) => (
                          <button
                            key={v.id}
                            onClick={() => addMember(v.id)}
                            className="w-full text-left px-3 py-2 text-sm hover:bg-stone-50 flex justify-between"
                          >
                            <span>{v.name}</span>
                            {v.areas.length > 0 && (
                              <span className="text-xs text-stone-400">{v.areas.map((a) => a.name).join(", ")}</span>
                            )}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* criar novo direto na área */}
                  <form onSubmit={createMember} className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      value={newMemberName}
                      onChange={(e) => setNewMemberName(e.target.value)}
                      placeholder="Novo integrante"
                      className={inputCls}
                    />
                    <input
                      value={newMemberWhats}
                      onChange={(e) => setNewMemberWhats(e.target.value)}
                      placeholder="WhatsApp (com DDD)"
                      className={inputCls}
                      required
                    />
                    <button
                      type="submit"
                      className="bg-stone-700 text-white py-2 px-4 rounded-xl hover:bg-stone-600 font-semibold"
                    >
                      Adicionar novo
                    </button>
                  </form>
                </div>

                {members.length === 0 ? (
                  <div className="p-8 text-center text-stone-400">Nenhum integrante nesta área</div>
                ) : (
                  <div className="divide-y divide-stone-100">
                    {members.map((m) => (
                      <div key={m.id} className="px-4 py-2.5 flex justify-between items-center">
                        <span className="text-stone-800">{m.name}</span>
                        <button
                          onClick={() => removeMember(m.id)}
                          className="text-sm text-red-600 hover:text-red-700"
                        >
                          Remover
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
