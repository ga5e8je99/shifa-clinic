"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { nextPrescriptionCode } from "@/lib/ids";
import { requirePermission } from "@/lib/session";

export async function createPrescription(formData: FormData) {
  const locale = String(formData.get("locale") ?? "ar");
  const user = await requirePermission(locale, "prescriptions.write");
  const patientId = String(formData.get("patientId") ?? "");
  const doctorId = String(formData.get("doctorId") ?? user.doctorId ?? "");
  const encounterId = String(formData.get("encounterId") ?? "") || null;

  const drugIds = formData.getAll("drugId").map(String).filter(Boolean);
  const dosages = formData.getAll("dosage").map(String);
  const frequencies = formData.getAll("frequency").map(String);
  const durations = formData.getAll("durationDays").map(String);
  const quantities = formData.getAll("quantity").map(String);

  if (!patientId || !doctorId || drugIds.length === 0) redirect(`/${locale}/prescriptions/new?error=required`);

  const items = drugIds.map((drugId, i) => ({
    drugId,
    dosage: dosages[i] || "1",
    frequency: frequencies[i] || "1",
    durationDays: Number(durations[i] || 1),
    quantity: Number(quantities[i] || 1),
  }));

  const prescription = await db.prescription.create({
    data: {
      code: await nextPrescriptionCode(),
      patientId,
      doctorId,
      encounterId,
      notes: String(formData.get("notes") ?? "") || null,
      items: { create: items },
    },
  });

  await db.auditLog.create({
    data: { userId: user.id, userName: user.name, action: "prescription.create", entity: "Prescription", entityId: prescription.id, detail: prescription.code },
  });

  revalidatePath(`/${locale}/prescriptions`);
  redirect(`/${locale}/prescriptions/${prescription.id}`);
}

export async function dispensePrescription(formData: FormData) {
  const locale = String(formData.get("locale") ?? "ar");
  const user = await requirePermission(locale, "prescriptions.dispense");
  const id = String(formData.get("id") ?? "");

  const prescription = await db.prescription.findUnique({ where: { id }, include: { items: { include: { drug: true } } } });
  if (!prescription || prescription.status !== "ACTIVE") redirect(`/${locale}/prescriptions/${id}`);

  let short = false;
  for (const item of prescription.items) {
    const available = item.drug.stockQty;
    const take = Math.min(available, item.quantity);
    if (take < item.quantity) short = true;
    if (take > 0) {
      await db.drug.update({ where: { id: item.drugId }, data: { stockQty: { decrement: take } } });
      await db.stockMovement.create({
        data: {
          drugId: item.drugId,
          type: "OUT",
          quantity: take,
          reason: `Prescription ${prescription.code}`,
          refType: "Prescription",
          refId: prescription.id,
          userId: user.id,
        },
      });
    }
  }

  await db.prescription.update({
    where: { id },
    data: { status: short ? "PARTIAL" : "DISPENSED", dispensedAt: new Date() },
  });

  await db.auditLog.create({
    data: { userId: user.id, userName: user.name, action: "prescription.dispense", entity: "Prescription", entityId: id, detail: short ? "partial" : "full" },
  });

  revalidatePath(`/${locale}/prescriptions/${id}`);
  revalidatePath(`/${locale}/pharmacy`);
}

export async function cancelPrescription(formData: FormData) {
  const locale = String(formData.get("locale") ?? "ar");
  await requirePermission(locale, "prescriptions.write");
  const id = String(formData.get("id") ?? "");
  await db.prescription.update({ where: { id }, data: { status: "CANCELLED" } });
  revalidatePath(`/${locale}/prescriptions/${id}`);
}
