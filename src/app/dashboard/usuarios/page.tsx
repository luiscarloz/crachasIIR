"use client";

import { useState, useEffect, useCallback } from "react";
import { api } from "@/lib/base-path";

type Area = { id: string; name: string };
type User = {
  id: string;
  username: string;
  role: "admin" | "leader" | "balcao";
  name: string | null;
  active: boolean;
  area: Area | null;
};

const ROLE_LABEL: Record<User["role"], string> = {
  admin: "Admin",
  leader: "Líder",
  balcao: "Balcão",
};

const inputCls =
  "w-full px-3 py-2.5 border border-stone-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-stone-900";
const labelCls = "block text-xs font-semibold uppercase tracking-wide text-stone-500 mb-1.5";

export default function UsuariosPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [areas, setAreas] = useState<Area[]>([]);

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState<User["role"]>("leader");
  const [areaId, setAreaId] = useState("");
  const [message, setMessage] = useState({ text: "", type: "" });
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    const [u, a] = await Promise.all([fetch(api("/api/users")), fetch(api("/api/areas"))]);
    if (u.ok) setUsers(await u.json());
    if (a.ok) setAreas(await a.json());
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!username || !password) return;
    if (role === "leader" && !areaId) {
      setMessage({ text: "Selecione a área do líder.", type: "error" });
      return;
    }
    setLoading(true);
    setMessage({ text: "", type: "" });
    const res = await fetch(api("/api/users"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password, role, areaId, name }),
    });
    if (res.ok) {
      setUsername("");
      setPassword("");
      setName("");
      setMessage({ text: "Usuário criado.", type: "success" });
      load();
    } else {
      const data = await res.json().catch(() => ({}));
      setMessage({ text: data.error || "Erro ao criar usuário", type: "error" });
    }
    setLoading(false);
  }

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold text-stone-900">Usuários</h1>

      <div className="bg-white rounded-2xl shadow-sm border border-stone-200 p-6">
        <h2 className="font-semibold text-stone-900 mb-4">Criar usuário</h2>
        {message.text && (
          <div
            className={`mb-4 p-3 rounded-xl text-sm font-medium ${
              message.type === "success" ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"
            }`}
          >
            {message.text}
          </div>
        )}
        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>Usuário (login)</label>
            <input
              type="text"
              autoCapitalize="none"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className={inputCls}
              placeholder="ex: palco"
              required
            />
          </div>
          <div>
            <label className={labelCls}>Senha</label>
            <input
              type="text"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={inputCls}
              required
            />
          </div>
          <div>
            <label className={labelCls}>Nome (opcional)</label>
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Perfil</label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as User["role"])}
              className={inputCls}
            >
              <option value="leader">Líder</option>
              <option value="balcao">Balcão</option>
              <option value="admin">Admin</option>
            </select>
          </div>
          {role === "leader" && (
            <div>
              <label className={labelCls}>Área do líder</label>
              <select value={areaId} onChange={(e) => setAreaId(e.target.value)} className={inputCls}>
                <option value="">Selecione a área</option>
                {areas.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div className="flex items-end">
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-stone-950 text-white py-2.5 px-4 rounded-xl hover:bg-stone-800 disabled:bg-stone-400 font-semibold"
            >
              Criar usuário
            </button>
          </div>
        </form>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-stone-200">
        <div className="p-4 border-b border-stone-100">
          <h2 className="font-semibold text-stone-900">
            Usuários cadastrados
            <span className="ml-2 text-sm font-normal text-stone-500">({users.length})</span>
          </h2>
        </div>
        {users.length === 0 ? (
          <div className="p-8 text-center text-stone-400">Nenhum usuário</div>
        ) : (
          <div className="divide-y divide-stone-100">
            {users.map((u) => (
              <div key={u.id} className="px-4 py-3 flex justify-between items-center gap-4">
                <div>
                  <span className="font-medium text-stone-900">{u.username}</span>
                  {u.name && <span className="ml-2 text-sm text-stone-500">{u.name}</span>}
                  {u.area && (
                    <span className="ml-2 text-xs bg-stone-100 text-stone-600 px-2 py-0.5 rounded-full">
                      {u.area.name}
                    </span>
                  )}
                </div>
                <span className="text-sm bg-blue-50 text-blue-700 px-3 py-1 rounded-full shrink-0">
                  {ROLE_LABEL[u.role]}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
