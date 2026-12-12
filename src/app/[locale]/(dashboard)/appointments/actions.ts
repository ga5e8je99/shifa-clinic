"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requirePermission, getSessionUser } from "@/lib/session";
import type { AppointmentStatus, AppointmentType } from "@prisma/client";

export async function createAppointment(formData: FormData) {
  const locale = String(formData.get("locale") ?? "ar");
  const user = await requirePermission(locale, "appointments.write");
  const patientId = String(formData.get("patientId") ?? "");
  const doctorId = String(formData.get("doctorId") ?? "");
  const when = String(formData.get("scheduledAt") ?? "");
  if (!patientId || !doctorId || !when) redirect(`/${locale}/appointments/new?error=required`);

  const appointment = await db.appointment.create({
    data: {
      patientId,
      doctorId,
      scheduledAt: new Date(when),
      durationMin: Number(formData.get("durationMin") ?? 30),
      type: (String(formData.get("type") ?? "CONSULTATION") as AppointmentType),
      reason: String(formData.get("reason") ?? "") || null,
      notes: String(formData.get("notes") ?? "") || null,
      createdById: user.id,
    },
  });

  await db.auditLog.create({
    data: { userId: user.id, userName: user.name, action: "appointment.create", entity: "Appointment", entityId: appointment.id },
  });

  revalidatePath(`/${locale}/appointments`);
  redirect(`/${locale}/appointments?date=${when.slice(0, 10)}`);
}

const ALLOWED: Record<string, AppointmentStatus[]> = {
  CHECKED_IN: ["SCHEDULED"],
  IN_PROGRESS: ["SCHEDULED", "CHECKED_IN"],
  COMPLETED: ["IN_PROGRESS", "CHECKED_IN"],
  CANCELLED: ["SCHEDULED", "CHECKED_IN"],
  NO_SHOW: ["SCHEDULED"],
};

export async function setAppointmentStatus(formData: FormData) {
  const locale = String(formData.get("locale") ?? "ar");
  const user = await requirePermission(locale, "appointments.write");
  const id = String(formData.get("id") ?? "");
  const next = String(formData.get("status") ?? "") as AppointmentStatus;
  const appointment = await db.appointment.findUnique({ where: { id } });
  if (!appointment) redirect(`/${locale}/appointments`);
  if (!(ALLOWED[next] ?? []).includes(appointment.status)) redirect(`/${locale}/appointments`);

  await db.appointment.update({ where: { id }, data: { status: next } });

  // Completing a visit opens its clinical record so the doctor lands on the encounter.
  if (next === "IN_PROGRESS") {
    const existing = await db.encounter.findUnique({ where: { appointmentId: id } });
    if (!existing) {
      const encounter = await db.encounter.create({
        data: {
          patientId: appointment.patientId,
          doctorId: appointment.doctorId,
          appointmentId: appointment.id,
          chiefComplaint: appointment.reason ?? "—",
          diagnosis: "—",
        },
      });
      await db.auditLog.create({
        data: { userId: user.id, userName: user.name, action: "encounter.open", entity: "Encounter", entityId: encounter.id },
      });
      revalidatePath(`/${locale}/appointments`);
      redirect(`/${locale}/encounters/${encounter.id}`);
    }
  }

  revalidatePath(`/${locale}/appointments`);
}
