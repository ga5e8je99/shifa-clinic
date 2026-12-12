import { getT } from "@/lib/dict";
import { isLocale } from "@/lib/locale";
import { requirePermission } from "@/lib/session";
import { PageHeader } from "@/components/app/ui";
import { PatientForm } from "../patient-form";
import { createPatient } from "../actions";

export default async function NewPatientPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const l = isLocale(locale) ? locale : "ar";
  const t = getT(l);
  await requirePermission(l, "patients.write");
  return (
    <div>
      <PageHeader title={t("patients.new")} subtitle={t("patients.subtitle")} />
      <PatientForm t={t} locale={l} action={createPatient} submitLabel={t("common.save")} />
    </div>
  );
}
