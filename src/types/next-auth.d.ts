import type { Role } from "@/lib/auth";

declare module "next-auth" {
  interface User {
    role?: Role;
    areaId?: string | null;
  }

  interface Session {
    user: {
      name?: string | null;
      email?: string | null;
      image?: string | null;
      role?: Role;
      areaId?: string | null;
    };
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    role?: Role;
    areaId?: string | null;
  }
}
