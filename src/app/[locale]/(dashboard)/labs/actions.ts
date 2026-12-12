"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { nextLabCode } from "@/lib/ids";
import { requirePermission } from "@/lib/session";
import type { LabPriority, LabStatus } from "@prisma/client";

export async function createLabOrder(formData: FormData) {
  const locale = String(formData.get("locale") ?? "ar");
  const user = await requirePermission(locale, "labs.write");
  const patientId = String(formData.get("patientId") ?? "");
  const doctorId = String(formData.get("doctorId") ?? user.doctorId ?? "");
  const testIds = formData.getAll("testId").map(String).filter(Boolean);
  const encounterId = String(formData.get("encounterId") ?? "") || null;
  if (!patientId || !doctorId || !testIds.length) redirect(`/${locale}/labs/new?error=required`);

  const priority = (String(formData.get("priority") ?? "ROUTINE") as LabPriority);
  let firstId = "";
  for (const testId of testIds) {
    const order = await db.labOrder.create({
      data: { code: await nextLabCode(), patientId, doctorId, encounterId, testId, priority },
    });
    if (!firstId) firstId = order.id;
  }

  await db.auditLog.create({
    data: { userId: user.id, userName: user.name, action: "lab.create", entity: "LabOrder", entityId: firstId, detail: `${testIds.length} tests` },
  });

  revalidatePath(`/${locale}/labs`);
  redirect(`/${locale}/labs`);
}

const ALLOWED: Record<string, LabStatus[]> = {
  COLLECTED: ["ORDERED"],
  IN_PROGRESS: ["ORDERED", "COLLECTED"],
  COMPLETED: ["COLLECTED", "IN_PROGRESS"],
  CANCELLED: ["ORDERED", "COLLECTED", "IN_PROGRESS"],
};

export async function setLabStatus(formData: FormData) {
  const locale = String(formData.get("locale") ?? "ar");
  await requirePermission(locale, "labs.write");
  const id = String(formData.get("id") ?? "");
  const next = String(formData.get("status") ?? "") as LabStatus;
  const order = await db.labOrder.findUnique({ where: { id } });
  if (!order || !(ALLOWED[next] ?? []).includes(order.status)) redirect(`/${locale}/labs/${id}`);

  await db.labOrder.update({
    where: { id },
    data: {
      status: next,
      collectedAt: next === "COLLECTED" ? new Date() : order.collectedAt,
    },
  });
  revalidatePath(`/${locale}/labs/${id}`);
}

export async function saveLabResult(formData: FormData) {
  const locale = String(formData.get("locale") ?? "ar");
  await requirePermission(locale, "labs.write");
  const id = String(formData.get("id") ?? "");
  const value = String(formData.get("resultValue") ?? "").trim();
  const notes = String(formData.get("resultNotes") ?? "").trim();
  if (!value) redirect(`/${locale}/labs/${id}`);

  await db.labOrder.update({
    where: { id },
    data: { resultValue: value, resultNotes: notes || null, resultAt: new Date(), status: "COMPLETED" },
  });
  revalidatePath(`/${locale}/labs/${id}`);
}
