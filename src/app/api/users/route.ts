import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { guard } from "@/lib/session-helpers";
import { supabaseRest } from "@/lib/supabase-rest";

export async function GET() {
  const { error } = await guard(["admin"]);
  if (error) return error;

  const users = await supabaseRest("crachas_users", {
    query: {
      select: "id,username,role,name,active,area:crachas_areas(id,name)",
      order: "role.asc,username.asc",
    },
  });

  return NextResponse.json(users);
}

export async function POST(req: Request) {
  const { error } = await guard(["admin"]);
  if (error) return error;

  const { username, password, role, areaId, name } = await req.json();
  const user = username?.trim().toLowerCase();
  if (!user || !password || !role) {
    return NextResponse.json({ error: "Usuario, senha e perfil obrigatorios" }, { status: 400 });
  }
  if (!["admin", "leader", "balcao"].includes(role)) {
    return NextResponse.json({ error: "Perfil invalido" }, { status: 400 });
  }
  if (role === "leader" && !areaId) {
    return NextResponse.json({ error: "Lider precisa de area" }, { status: 400 });
  }

  try {
    const [created] = (await supabaseRest("crachas_users", {
      method: "POST",
      body: {
        username: user,
        password_hash: bcrypt.hashSync(password, 10),
        role,
        area_id: role === "leader" ? areaId : null,
        name: name?.trim() || null,
      },
      query: { select: "id,username,role,name,active,area:crachas_areas(id,name)" },
      prefer: "return=representation",
    })) as unknown[];
    return NextResponse.json(created);
  } catch (e) {
    const msg = e instanceof Error ? e.message : "";
    if (msg.includes("duplicate") || msg.includes("23505")) {
      return NextResponse.json({ error: "Usuario ja existe" }, { status: 409 });
    }
    return NextResponse.json({ error: "Erro ao criar usuario" }, { status: 500 });
  }
}
