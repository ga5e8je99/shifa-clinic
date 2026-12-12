"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { nextDoctorCode } from "@/lib/ids";
import { requirePermission } from "@/lib/session";

export async function createDoctor(formData: FormData) {
  const locale = String(formData.get("locale") ?? "ar");
  await requirePermission(locale, "doctors.write");
  const name = String(formData.get("name") ?? "").trim();
  const departmentId = String(formData.get("departmentId") ?? "");
  if (!name || !departmentId) redirect(`/${locale}/doctors/new?error=required`);

  const nameAr = String(formData.get("nameAr") ?? "").trim() || name;
  await db.doctor.create({
    data: {
      code: await nextDoctorCode(),
      name,
      nameAr,
      specialty: String(formData.get("specialty") ?? "").trim() || "General",
      specialtyAr: String(formData.get("specialtyAr") ?? "").trim() || String(formData.get("specialty") ?? "عام"),
      departmentId,
      phone: String(formData.get("phone") ?? "").trim() || "—",
      email: String(formData.get("email") ?? "").trim() || "—",
      fee: Number(formData.get("fee") ?? 0),
      room: String(formData.get("room") ?? "") || null,
    },
  });

  revalidatePath(`/${locale}/doctors`);
  redirect(`/${locale}/doctors`);
}
