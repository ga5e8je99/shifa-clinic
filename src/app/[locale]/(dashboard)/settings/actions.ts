"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import bcryptjs from "bcryptjs";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/session";
import type { Role } from "@prisma/client";

export async function updateClinic(formData: FormData) {
  const locale = String(formData.get("locale") ?? "ar");
  await requirePermission(locale, "settings.write");
  const id = String(formData.get("id") ?? "");
  const data = {
    name: String(formData.get("name") ?? "").trim(),
    nameAr: String(formData.get("nameAr") ?? "").trim(),
    phone: String(formData.get("phone") ?? "").trim(),
    email: String(formData.get("email") ?? "").trim(),
    address: String(formData.get("address") ?? "").trim(),
    addressAr: String(formData.get("addressAr") ?? "").trim(),
    city: String(formData.get("city") ?? "").trim(),
    vatNumber: String(formData.get("vatNumber") ?? "").trim(),
    taxRate: Number(formData.get("taxRate") ?? 15),
  };
  if (id) await db.clinic.update({ where: { id }, data });
  else await db.clinic.create({ data });
  revalidatePath(`/${locale}/settings`);
}

const STAFF_ROLES: Role[] = ["ADMIN", "DOCTOR", "NURSE", "RECEPTION", "PHARMACIST", "LAB"];

export async function createUser(formData: FormData) {
  const locale = String(formData.get("locale") ?? "ar");
  await requirePermission(locale, "users.write");
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  const rawRole = String(formData.get("role") ?? "RECEPTION") as Role;
  const role: Role = STAFF_ROLES.includes(rawRole) ? rawRole : "RECEPTION";
  const rawDoctorId = String(formData.get("doctorId") ?? "").trim();
  const doctorId = role === "DOCTOR" && rawDoctorId ? rawDoctorId : null;
  if (!email || password.length < 6 || !name) redirect(`/${locale}/settings?error=required`);

  const existing = await db.user.findUnique({ where: { email } });
  if (existing) redirect(`/${locale}/settings?error=email`);

  await db.user.create({
    data: {
      email,
      passwordHash: await bcryptjs.hash(password, 10),
      name,
      nameAr: String(formData.get("nameAr") ?? "").trim() || name,
      role,
      doctorId,
      active: true,
    },
  });

  revalidatePath(`/${locale}/settings`);
}

export async function toggleUser(formData: FormData) {
  const locale = String(formData.get("locale") ?? "ar");
  await requirePermission(locale, "users.write");
  const id = String(formData.get("id") ?? "");
  const user = await db.user.findUnique({ where: { id } });
  if (!user) return;
  await db.user.update({ where: { id }, data: { active: !user.active } });
  revalidatePath(`/${locale}/settings`);
}
