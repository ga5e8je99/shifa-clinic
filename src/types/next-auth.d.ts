import type { Role } from "@prisma/client";
import "next-auth";
import "next-auth/jwt";

declare module "next-auth" {
  interface User {
    role?: Role;
    doctorId?: string | null;
    patientId?: string | null;
    nameAr?: string | null;
  }
  interface Session {
    user: {
      id: string;
      name?: string | null;
      email?: string | null;
      role: Role;
      doctorId: string | null;
      patientId: string | null;
      nameAr: string | null;
    };
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id?: string;
    role?: Role;
    doctorId?: string | null;
    patientId?: string | null;
    nameAr?: string | null;
  }
}
