"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requirePermission, getSessionUser } from "@/lib/session";

function str(fd: FormData, key: string): string | null {
  const v = fd.get(key);
  const s = typeof v === "string" ? v.trim() : "";
  return s.length ? s : null;
}

function vitalsFrom(fd: FormData) {
  const keys = ["bp", "hr", "temp", "weight", "height", "spo2", "glucose"] as const;
  const vitals: Record<string, string> = {};
  for (const k of keys) {
    const v = str(fd, k);
    if (v) vitals[k] = v;
  }
  return Object.keys(vitals).length ? vitals : undefined;
}

export async function createEncounter(formData: FormData) {
  const locale = String(formData.get("locale") ?? "ar");
  const user = await requirePermission(locale, "encounters.write");
  const patientId = String(formData.get("patientId") ?? "");
  const doctorId = String(formData.get("doctorId") ?? user.doctorId ?? "");
  if (!patientId || !doctorId) redirect(`/${locale}/encounters/new?error=required`);

  const visitDate = str(formData, "visitDate");
  const encounter = await db.encounter.create({
    data: {
      patientId,
      doctorId,
      visitDate: visitDate ? new Date(visitDate) : new Date(),
      chiefComplaint: str(formData, "chiefComplaint") ?? "—",
      history: str(formData, "history"),
      examination: str(formData, "examination"),
      diagnosis: str(formData, "diagnosis") ?? "—",
      icd10: str(formData, "icd10"),
      plan: str(formData, "plan"),
      notes: str(formData, "notes"),
      vitals: vitalsFrom(formData),
      followUpAt: str(formData, "followUpAt") ? new Date(str(formData, "followUpAt")!) : null,
    },
  });

  await db.auditLog.create({
    data: { userId: user.id, userName: user.name, action: "encounter.create", entity: "Encounter", entityId: encounter.id },
  });

  revalidatePath(`/${locale}/encounters`);
  redirect(`/${locale}/encounters/${encounter.id}`);
}

export async function updateEncounter(formData: FormData) {
  const locale = String(formData.get("locale") ?? "ar");
  const user = await requirePermission(locale, "encounters.write");
  const id = String(formData.get("id") ?? "");
  const existing = await db.encounter.findUnique({ where: { id } });
  if (!existing) redirect(`/${locale}/encounters`);

  await db.encounter.update({
    where: { id },
    data: {
      chiefComplaint: str(formData, "chiefComplaint") ?? existing.chiefComplaint,
      history: str(formData, "history"),
      examination: str(formData, "examination"),
      diagnosis: str(formData, "diagnosis") ?? existing.diagnosis,
      icd10: str(formData, "icd10"),
      plan: str(formData, "plan"),
      notes: str(formData, "notes"),
      vitals: vitalsFrom(formData),
      followUpAt: str(formData, "followUpAt") ? new Date(str(formData, "followUpAt")!) : null,
    },
  });

  await db.auditLog.create({
    data: { userId: user.id, userName: user.name, action: "encounter.update", entity: "Encounter", entityId: id },
  });

  revalidatePath(`/${locale}/encounters/${id}`);
  redirect(`/${locale}/encounters/${id}`);
}

export async function closeEncounter(formData: FormData) {
  const locale = String(formData.get("locale") ?? "ar");
  const user = await getSessionUser();
  await requirePermission(locale, "encounters.write");
  const id = String(formData.get("id") ?? "");
  await db.encounter.update({ where: { id }, data: { status: "CLOSED" } });
  await db.auditLog.create({
    data: { userId: user?.id, userName: user?.name, action: "encounter.close", entity: "Encounter", entityId: id },
  });
  revalidatePath(`/${locale}/encounters/${id}`);
}

export async function reopenEncounter(formData: FormData) {
  const locale = String(formData.get("locale") ?? "ar");
  await requirePermission(locale, "encounters.write");
  const id = String(formData.get("id") ?? "");
  await db.encounter.update({ where: { id }, data: { status: "OPEN" } });
  revalidatePath(`/${locale}/encounters/${id}`);
}
