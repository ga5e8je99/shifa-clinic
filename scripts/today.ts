import { PrismaClient } from "@prisma/client";
const db = new PrismaClient();
async function main() {
  const start = new Date(); start.setHours(0,0,0,0);
  const existing = await db.appointment.count({ where: { scheduledAt: { gte: start, lt: new Date(start.getTime()+86400000) } } });
  if (existing >= 8) { console.log("today already has", existing); return; }
  const patients = await db.patient.findMany({ take: 12, orderBy: { mrn: "asc" } });
  const doctors = await db.doctor.findMany({ take: 5, orderBy: { code: "asc" } });
  const times = [9,10,11,11,12,13,14,15,16,16,17,18];
  const statuses = ["COMPLETED","COMPLETED","CHECKED_IN","CHECKED_IN","IN_PROGRESS","SCHEDULED","SCHEDULED","SCHEDULED","SCHEDULED","CHECKED_IN","SCHEDULED","SCHEDULED"] as const;
  let made = 0;
  for (let i = 0; i < 12; i++) {
    const at = new Date(start.getTime()); at.setHours(times[i], i % 2 ? 30 : 0, 0, 0);
    const patient = patients[i % patients.length];
    const doctor = doctors[i % doctors.length];
    const appt = await db.appointment.create({ data: { patientId: patient.id, doctorId: doctor.id, scheduledAt: at, durationMin: 30, type: "CONSULTATION", status: statuses[i], reason: "زيارة اليوم" } });
    made++;
    if (statuses[i] === "COMPLETED") {
      await db.encounter.create({ data: { patientId: patient.id, doctorId: doctor.id, appointmentId: appt.id, visitDate: at, chiefComplaint: "متابعة", diagnosis: "متابعة دورية · Routine follow-up", icd10: "Z00.0", plan: "متابعة بعد شهر", status: "CLOSED", vitals: { bp: "120/80", hr: "76", temp: "36.8" } } });
    }
  }
  console.log("created", made, "appointments for today");
}
main().finally(() => db.$disconnect());
