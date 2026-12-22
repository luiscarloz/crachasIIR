"use client";

import { useSession, signOut } from "next-auth/react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import { useEffect } from "react";
import { BASE_PATH } from "@/lib/base-path";
import type { Role } from "@/lib/auth";

type NavItem = { href: string; label: string; roles: Role[] };

const NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", label: "Check-in", roles: ["admin", "balcao"] },
  { href: "/dashboard/entradas", label: "Entradas", roles: ["admin", "balcao"] },
  { href: "/dashboard/cultos", label: "Cultos", roles: ["admin"] },
  { href: "/dashboard/escala", label: "Escala", roles: ["admin", "leader"] },
  { href: "/dashboard/areas", label: "Áreas", roles: ["admin"] },
  { href: "/dashboard/voluntarios", label: "Voluntários", roles: ["admin", "leader"] },
  { href: "/dashboard/relatorios", label: "Relatórios", roles: ["admin", "leader"] },
  { href: "/dashboard/usuarios", label: "Usuários", roles: ["admin"] },
];

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { data: session, status } = useSession();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (status === "unauthenticated") router.push("/login");
  }, [status, router]);

  if (status === "loading") {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-gray-500">Carregando...</p>
      </div>
    );
  }

  if (!session) return null;

  const role = (session.user?.role ?? "balcao") as Role;
  const navItems = NAV_ITEMS.filter((item) => item.roles.includes(role));

  return (
    <div className="min-h-screen bg-[#f4f1ea]">
      <nav className="bg-white/95 shadow-sm border-b border-stone-200">
        <div className="max-w-6xl mx-auto px-4">
          <div className="flex justify-between h-16 items-center">
            <div className="flex items-center gap-8">
              <Link href="/dashboard" className="flex items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`${BASE_PATH}/iir-logo.svg`}
                  alt="IIR"
                  className="h-9 w-auto"
                />
                <span className="sr-only">IIR</span>
              </Link>
              <div className="flex gap-1 flex-wrap">
                {navItems.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                      pathname === item.href
                        ? "bg-stone-950 text-white"
                        : "text-stone-600 hover:bg-stone-100"
                    }`}
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            </div>
            <div className="flex items-center gap-4">
              {session.user?.name && (
                <span className="hidden sm:inline text-sm text-stone-500">
                  {session.user.name}
                </span>
              )}
              <button
                onClick={() => signOut({ callbackUrl: `${BASE_PATH}/login` })}
                className="text-sm text-stone-500 hover:text-stone-900"
              >
                Sair
              </button>
            </div>
          </div>
        </div>
      </nav>
      <main className="max-w-6xl mx-auto px-4 py-8">{children}</main>
    </div>
  );
}
