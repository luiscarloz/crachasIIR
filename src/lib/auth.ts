import { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { supabaseRest } from "@/lib/supabase-rest";

export type Role = "admin" | "leader" | "balcao";

type SupabaseUser = {
  id: string;
  username: string;
  password_hash: string;
  role: Role;
  area_id: string | null;
  name: string | null;
};

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: "Credenciais",
      credentials: {
        username: { label: "Usuário", type: "text" },
        password: { label: "Senha", type: "password" },
      },
      async authorize(credentials) {
        // O formulário envia o identificador no campo `username`.
        const username = credentials?.username?.trim().toLowerCase();
        const password = credentials?.password ?? "";
        if (!username || !password) return null;

        // 1) Usuário cadastrado no banco (admin / líder / balcão).
        try {
          const [user] = await supabaseRest<SupabaseUser[]>("crachas_users", {
            query: {
              select: "id,username,password_hash,role,area_id,name",
              username: `eq.${username}`,
              active: "eq.true",
              limit: "1",
            },
          });

          if (user && bcrypt.compareSync(password, user.password_hash)) {
            return {
              id: user.id,
              name: user.name || user.username,
              email: user.username,
              role: user.role,
              areaId: user.area_id,
            } as unknown as import("next-auth").User;
          }
        } catch {
          // Se o banco não responder, ainda permite o fallback de env abaixo.
        }

        // 2) Fallback de emergência: admin por variável de ambiente.
        const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
        const adminPassword = process.env.ADMIN_PASSWORD;
        if (adminEmail && adminPassword && username === adminEmail && password === adminPassword) {
          return {
            id: "env-admin",
            name: "Admin",
            email: adminEmail,
            role: "admin",
            areaId: null,
          } as unknown as import("next-auth").User;
        }

        return null;
      },
    }),
  ],
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
  secret: process.env.NEXTAUTH_SECRET || "mock-secret-change-in-production",
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.role = (user as { role?: Role }).role ?? "balcao";
        token.areaId = (user as { areaId?: string | null }).areaId ?? null;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.role = (token.role as Role) ?? "balcao";
        session.user.areaId = (token.areaId as string | null) ?? null;
      }
      return session;
    },
  },
};
