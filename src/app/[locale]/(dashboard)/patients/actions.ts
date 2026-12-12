"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/session";
import { nextPatientMrn } from "@/lib/ids";
import { getSessionUser } from "@/lib/session";
import type { BloodType, Gender } from "@prisma/client";

function str(fd: FormData, key: string): string | null {
  const v = fd.get(key);
  const s = typeof v === "string" ? v.trim() : "";
  return s.length ? s : null;
}

export async function createPatient(formData: FormData) {
  const locale = String(formData.get("locale") ?? "ar");
  await requirePermission(locale, "patients.write");
  const name = str(formData, "name");
  const nameAr = str(formData, "nameAr") ?? name;
  const phone = str(formData, "phone");
  if (!name || !phone) redirect(`/${locale}/patients/new?error=required`);

  const user = await getSessionUser();
  const patient = await db.patient.create({
    data: {
      mrn: await nextPatientMrn(),
      name: name!,
      nameAr: nameAr!,
      gender: (str(formData, "gender") ?? "MALE") as Gender,
      dateOfBirth: new Date(str(formData, "dateOfBirth") ?? "1990-01-01"),
      phone: phone!,
      email: str(formData, "email"),
      nationalId: str(formData, "nationalId"),
      address: str(formData, "address"),
      city: str(formData, "city"),
      bloodType: (str(formData, "bloodType") as BloodType | null) ?? null,
      allergies: str(formData, "allergies"),
      chronicConditions: str(formData, "chronicConditions"),
      insuranceProvider: str(formData, "insuranceProvider"),
      insuranceNumber: str(formData, "insuranceNumber"),
      emergencyName: str(formData, "emergencyName"),
      emergencyPhone: str(formData, "emergencyPhone"),
    },
  });

  await db.auditLog.create({
    data: { userId: user?.id, userName: user?.name, action: "patient.create", entity: "Patient", entityId: patient.id, detail: patient.mrn },
  });

  revalidatePath(`/${locale}/patients`);
  redirect(`/${locale}/patients/${patient.id}`);
}

export async function updatePatient(formData: FormData) {
  const locale = String(formData.get("locale") ?? "ar");
  await requirePermission(locale, "patients.write");
  const id = String(formData.get("id") ?? "");
  if (!id) redirect(`/${locale}/patients`);

  await db.patient.update({
    where: { id },
    data: {
      name: str(formData, "name") ?? undefined,
      nameAr: str(formData, "nameAr") ?? undefined,
      gender: (str(formData, "gender") as Gender | null) ?? undefined,
      dateOfBirth: str(formData, "dateOfBirth") ? new Date(str(formData, "dateOfBirth")!) : undefined,
      phone: str(formData, "phone") ?? undefined,
      email: str(formData, "email"),
      nationalId: str(formData, "nationalId"),
      address: str(formData, "address"),
      city: str(formData, "city"),
      bloodType: (str(formData, "bloodType") as BloodType | null) ?? null,
      allergies: str(formData, "allergies"),
      chronicConditions: str(formData, "chronicConditions"),
      insuranceProvider: str(formData, "insuranceProvider"),
      insuranceNumber: str(formData, "insuranceNumber"),
      emergencyName: str(formData, "emergencyName"),
      emergencyPhone: str(formData, "emergencyPhone"),
    },
  });

  revalidatePath(`/${locale}/patients`);
  redirect(`/${locale}/patients/${id}`);
}
