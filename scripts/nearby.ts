import { PrismaClient } from "@prisma/client";
const db = new PrismaClient();
async function main() {
  const start = new Date(); start.setHours(0,0,0,0);
  const patients = await db.patient.findMany({ take: 20, orderBy: { mrn: "desc" } });
  const doctors = await db.doctor.findMany({ take: 4, orderBy: { code: "asc" } });
  let made = 0;
  for (const [dayOffset, count] of [[-1, 5], [1, 6]] as const) {
    const day = new Date(start.getTime() + dayOffset * 86400000);
    const existing = await db.appointment.count({ where: { scheduledAt: { gte: day, lt: new Date(day.getTime()+86400000) } } });
    for (let i = existing; i < count; i++) {
      const at = new Date(day.getTime()); at.setHours(9 + i, i % 2 ? 30 : 0, 0, 0);
      await db.appointment.create({ data: { patientId: patients[i % patients.length].id, doctorId: doctors[i % doctors.length].id, scheduledAt: at, durationMin: 30, type: i % 3 === 0 ? "FOLLOW_UP" : "CONSULTATION", status: dayOffset < 0 ? "COMPLETED" : "SCHEDULED", reason: dayOffset < 0 ? "متابعة" : "حجز جديد" } });
      made++;
    }
  }
  console.log("created", made);
}
main().finally(() => db.$disconnect());
