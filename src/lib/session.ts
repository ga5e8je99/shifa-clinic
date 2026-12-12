import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { can, type Permission } from "@/lib/permissions";
import type { Role } from "@prisma/client";

export interface SessionUser {
  id: string;
  name: string;
  nameAr: string;
  email: string;
  role: Role;
  doctorId: string | null;
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const session = await auth();
  if (!session?.user?.id) return null;
  return {
    id: session.user.id,
    name: session.user.name ?? "",
    nameAr: session.user.nameAr ?? session.user.name ?? "",
    email: session.user.email ?? "",
    role: session.user.role,
    doctorId: session.user.doctorId,
  };
}

export async function requireUser(locale: string): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect(`/${locale}/login`);
  return user;
}

export async function requirePermission(locale: string, permission: Permission): Promise<SessionUser> {
  const user = await requireUser(locale);
  if (!can(user.role, permission)) redirect(`/${locale}/forbidden`);
  return user;
}
