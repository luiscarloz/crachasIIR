"use client";

import { SessionProvider } from "next-auth/react";
import { BASE_PATH } from "@/lib/base-path";

export function Providers({ children }: { children: React.ReactNode }) {
  // next-auth não herda o basePath do Next automaticamente — aponta o client
  // para a rota de auth correta (ex.: /crachas/api/auth).
  return (
    <SessionProvider basePath={`${BASE_PATH}/api/auth`}>
      {children}
    </SessionProvider>
  );
}
