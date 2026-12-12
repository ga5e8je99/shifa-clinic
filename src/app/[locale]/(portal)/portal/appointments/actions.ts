"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { AppointmentType } from "@prisma/client";
import { db } from "@/lib/db";
import { isLocale } from "@/lib/locale";
import { requirePatient } from "@/lib/session";

const ALLOWED_TYPES: AppointmentType[] = [
  "CONSULTATION",
  "FOLLOW_UP",
  "PROCEDURE",
  "TELEMEDICINE",
];

export async function bookPatientAppointment(formData: FormData) {
  const rawLocale = String(formData.get("locale") ?? "ar");
  const locale = isLocale(rawLocale) ? rawLocale : "ar";
  const user = await requirePatient(locale);

  const doctorId = String(formData.get("doctorId") ?? "").trim();
  const whenRaw = String(formData.get("scheduledAt") ?? "").trim();
  const rawType = String(formData.get("type") ?? "CONSULTATION") as AppointmentType;
  const type: AppointmentType = ALLOWED_TYPES.includes(rawType) ? rawType : "CONSULTATION";
  const reason = String(formData.get("reason") ?? "").trim().slice(0, 300) || null;

  const scheduledAt = new Date(whenRaw);
  if (!doctorId || !whenRaw || Number.isNaN(scheduledAt.getTime())) {
    redirect(`/${locale}/portal/appointments?error=invalid`);
  }

  const doctor = await db.doctor.findFirst({
    where: { id: doctorId, active: true },
    select: { id: true },
  });
  if (!doctor) {
    redirect(`/${locale}/portal/appointments?error=invalid`);
  }

  const appt = await db.appointment.create({
    data: {
      patientId: user.patientId,
      doctorId: doctor.id,
      scheduledAt,
      durationMin: 30,
      type,
      status: "SCHEDULED",
      reason,
      createdById: user.id,
    },
  });

  await db.auditLog.create({
    data: {
      userId: user.id,
      userName: user.name,
      action: "CREATE",
      entity: "Appointment",
      entityId: appt.id,
      detail: "Booked via Patient Portal",
    },
  });

  revalidatePath(`/${locale}/portal`);
  revalidatePath(`/${locale}/portal/appointments`);
  redirect(`/${locale}/portal/appointments?status=booked`);
}

export async function cancelPatientAppointment(formData: FormData) {
  const rawLocale = String(formData.get("locale") ?? "ar");
  const locale = isLocale(rawLocale) ? rawLocale : "ar";
  const user = await requirePatient(locale);
  const id = String(formData.get("id") ?? "").trim();
  if (!id) return;

  const appt = await db.appointment.findFirst({
    where: { id, patientId: user.patientId, status: "SCHEDULED" },
    select: { id: true },
  });
  if (!appt) return;

  await db.appointment.update({
    where: { id: appt.id },
    data: { status: "CANCELLED" },
  });

  await db.auditLog.create({
    data: {
      userId: user.id,
      userName: user.name,
      action: "CANCEL",
      entity: "Appointment",
      entityId: appt.id,
      detail: "Cancelled via Patient Portal",
    },
  });

  revalidatePath(`/${locale}/portal`);
  revalidatePath(`/${locale}/portal/appointments`);
  redirect(`/${locale}/portal/appointments?status=cancelled`);
}
