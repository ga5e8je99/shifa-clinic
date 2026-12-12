import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getT } from "@/lib/dict";
import { isLocale } from "@/lib/locale";
import { requirePermission } from "@/lib/session";
import { PageHeader } from "@/components/app/ui";
import { PatientForm } from "../../patient-form";
import { updatePatient } from "../../actions";

export default async function EditPatientPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  const l = isLocale(locale) ? locale : "ar";
  const t = getT(l);
  await requirePermission(l, "patients.write");
  const patient = await db.patient.findUnique({ where: { id } });
  if (!patient) notFound();

  return (
    <div>
      <PageHeader title={t("patients.edit")} subtitle={patient.mrn} />
      <PatientForm t={t} locale={l} action={updatePatient} submitLabel={t("common.save")} values={patient} />
    </div>
  );
}
