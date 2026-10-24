import { getServerSession, type Session } from "next-auth";
import { NextResponse } from "next/server";
import { authOptions, type Role } from "@/lib/auth";

export async function getSession(): Promise<Session | null> {
  return getServerSession(authOptions);
}

export function hasRole(session: Session | null, roles: Role[]): boolean {
  const role = session?.user?.role;
  return !!role && roles.includes(role);
}

/**
 * Guarda de rota de API. Uso:
 *   const { session, error } = await guard(["admin"]);
 *   if (error) return error;
 * Sem `roles`, exige apenas estar autenticado.
 */
export async function guard(
  roles?: Role[],
): Promise<{ session: Session; error: null } | { session: null; error: NextResponse }> {
  const session = await getSession();
  if (!session) {
    return { session: null, error: NextResponse.json({ error: "Nao autorizado" }, { status: 401 }) };
  }
  if (roles && !hasRole(session, roles)) {
    return { session: null, error: NextResponse.json({ error: "Acesso negado" }, { status: 403 }) };
  }
  return { session, error: null };
}

/**
 * Área que o usuário pode manipular. Admin não tem restrição (null);
 * líder fica preso à própria área.
 */
export function areaScope(session: Session): string | null {
  if (session.user?.role === "leader") return session.user.areaId ?? null;
  return null;
}

/**
 * Líder sem área vinculada: não deve ver/manipular nada (evita cair no
 * caminho "sem escopo" e enxergar tudo). Admin fala com o líder pra ligar
 * a conta à área correta.
 */
export function leaderWithoutArea(session: Session): boolean {
  return session.user?.role === "leader" && !session.user?.areaId;
}
