import { db } from "@/lib/db";
import { getT } from "@/lib/dict";
import { isLocale, pick } from "@/lib/locale";
import { requirePermission } from "@/lib/session";
import { Field, PageHeader, inputClass } from "@/components/app/ui";
import { EncounterForm } from "../encounter-form";
import { createEncounter } from "../actions";

export default async function NewEncounterPage({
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
  const user = await requirePermission(l, "encounters.write");

  const [patients, doctors] = await Promise.all([
    db.patient.findMany({ where: { active: true }, orderBy: { name: "asc" } }),
    db.doctor.findMany({ where: { active: true }, orderBy: { name: "asc" } }),
  ]);

  return (
    <div>
      <PageHeader title={t("encounters.new")} subtitle={t("encounters.subtitle")} />
      <EncounterForm
        t={t}
        locale={l}
        action={createEncounter}
        submitLabel={t("common.save")}
        patientField={
          <Field label={t("common.patient")}>
            <select name="patientId" required defaultValue={patientId ?? ""} className={inputClass}>
              <option value="">{t("common.select")}</option>
              {patients.map((p) => (
                <option key={p.id} value={p.id}>{pick(l, p.nameAr, p.name)} — {p.mrn}</option>
              ))}
            </select>
          </Field>
        }
        doctorField={
          <Field label={t("common.doctor")}>
            <select name="doctorId" required defaultValue={user.doctorId ?? ""} className={inputClass}>
              <option value="">{t("common.select")}</option>
              {doctors.map((d) => (
                <option key={d.id} value={d.id}>{pick(l, d.nameAr, d.name)}</option>
              ))}
            </select>
          </Field>
        }
      />
    </div>
  );
}
