import { db } from "@/lib/db";
import { getT, type MsgKey } from "@/lib/dict";
import { isLocale, pick } from "@/lib/locale";
import { requirePermission } from "@/lib/session";
import { Field, PageHeader, inputClass, textareaClass } from "@/components/app/ui";
import { SubmitButton } from "@/components/app/submit-button";
import { createAppointment } from "../actions";

export default async function NewAppointmentPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ patientId?: string }>;
}) {
  const { locale } = await params;
  const { patientId } = await searchParams;
  const l = isLocale(locale) ? locale : "ar";
  const t = getT(l);
  await requirePermission(l, "appointments.write");

  const [patients, doctors] = await Promise.all([
    db.patient.findMany({ where: { active: true }, orderBy: { name: "asc" } }),
    db.doctor.findMany({ where: { active: true }, orderBy: { name: "asc" } }),
  ]);

  const now = new Date();
  now.setMinutes(0, 0, 0);
  now.setHours(now.getHours() + 1);
  const pad = (n: number) => String(n).padStart(2, "0");
  const defaultWhen = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}`;

  return (
    <div>
      <PageHeader title={t("appointments.new")} subtitle={t("appointments.subtitle")} />
      <form action={createAppointment} className="max-w-3xl space-y-4 rounded-xl bg-card p-5 ring-1 ring-foreground/10">
        <input type="hidden" name="locale" value={l} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("common.patient")}>
            <select name="patientId" required defaultValue={patientId ?? ""} className={inputClass}>
              <option value="">{t("common.select")}</option>
              {patients.map((p) => (
                <option key={p.id} value={p.id}>{pick(l, p.nameAr, p.name)} — {p.mrn}</option>
              ))}
            </select>
          </Field>
          <Field label={t("common.doctor")}>
            <select name="doctorId" required className={inputClass}>
              <option value="">{t("common.select")}</option>
              {doctors.map((d) => (
                <option key={d.id} value={d.id}>{pick(l, d.nameAr, d.name)} — {pick(l, d.specialtyAr, d.specialty)}</option>
              ))}
            </select>
          </Field>
          <Field label={t("appointments.when")}>
            <input type="datetime-local" name="scheduledAt" required defaultValue={defaultWhen} className={inputClass} dir="ltr" />
          </Field>
          <Field label={t("appointments.duration")}>
            <input type="number" name="durationMin" min={5} step={5} defaultValue={30} className={inputClass} dir="ltr" />
          </Field>
          <Field label={t("appointments.type")}>
            <select name="type" className={inputClass}>
              {["CONSULTATION", "FOLLOW_UP", "PROCEDURE", "TELEMEDICINE"].map((v) => (
                <option key={v} value={v}>{t(`appointments.type.${v}` as MsgKey)}</option>
              ))}
            </select>
          </Field>
          <Field label={t("appointments.reason")}>
            <input name="reason" className={inputClass} />
          </Field>
          <Field label={t("common.notes")} className="sm:col-span-2">
            <textarea name="notes" rows={2} className={textareaClass} />
          </Field>
        </div>
        <div className="flex justify-end">
          <SubmitButton>{t("common.save")}</SubmitButton>
        </div>
      </form>
    </div>
  );
}
