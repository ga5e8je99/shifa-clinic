import { db } from "@/lib/db";
import { getT } from "@/lib/dict";
import { isLocale, pick } from "@/lib/locale";
import { requirePermission } from "@/lib/session";
import { Field, PageHeader, inputClass, textareaClass } from "@/components/app/ui";
import { SubmitButton } from "@/components/app/submit-button";
import { createPrescription } from "../actions";
import { ItemsEditor } from "./items-editor";

export default async function NewPrescriptionPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ encounterId?: string; patientId?: string }>;
}) {
  const { locale } = await params;
  const sp = await searchParams;
  const l = isLocale(locale) ? locale : "ar";
  const t = getT(l);
  const user = await requirePermission(l, "prescriptions.write");

  const encounter = sp.encounterId
    ? await db.encounter.findUnique({ where: { id: sp.encounterId }, include: { patient: true } })
    : null;

  const [patients, doctors, drugs] = await Promise.all([
    db.patient.findMany({ where: { active: true }, orderBy: { name: "asc" } }),
    db.doctor.findMany({ where: { active: true }, orderBy: { name: "asc" } }),
    db.drug.findMany({ where: { active: true }, orderBy: { name: "asc" } }),
  ]);

  const patientId = encounter?.patientId ?? sp.patientId ?? "";

  return (
    <div>
      <PageHeader title={t("prescriptions.new")} subtitle={encounter ? pick(l, encounter.patient.nameAr, encounter.patient.name) : t("prescriptions.subtitle")} />
      <form action={createPrescription} className="max-w-4xl space-y-4 rounded-xl bg-card p-5 ring-1 ring-foreground/10">
        <input type="hidden" name="locale" value={l} />
        {encounter ? <input type="hidden" name="encounterId" value={encounter.id} /> : null}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("common.patient")}>
            <select name="patientId" required defaultValue={patientId} className={inputClass}>
              <option value="">{t("common.select")}</option>
              {patients.map((p) => (
                <option key={p.id} value={p.id}>{pick(l, p.nameAr, p.name)} — {p.mrn}</option>
              ))}
            </select>
          </Field>
          <Field label={t("common.doctor")}>
            <select name="doctorId" required defaultValue={encounter?.doctorId ?? user.doctorId ?? ""} className={inputClass}>
              <option value="">{t("common.select")}</option>
              {doctors.map((d) => (
                <option key={d.id} value={d.id}>{pick(l, d.nameAr, d.name)}</option>
              ))}
            </select>
          </Field>
        </div>

        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{t("prescriptions.items")}</p>
          <ItemsEditor
            drugs={drugs.map((d) => ({
              id: d.id,
              label: `${pick(l, d.nameAr, d.name)} ${d.strength}`,
              stock: d.stockQty,
              price: String(d.unitPrice),
            }))}
            labels={{
              drug: t("prescriptions.drug"),
              dosage: t("prescriptions.dosage"),
              frequency: t("prescriptions.frequency"),
              duration: t("prescriptions.duration"),
              quantity: t("common.quantity"),
              add: t("prescriptions.addItem"),
            }}
          />
        </div>

        <Field label={t("common.notes")}>
          <textarea name="notes" rows={2} className={textareaClass} />
        </Field>

        <div className="flex justify-end">
          <SubmitButton>{t("common.save")}</SubmitButton>
        </div>
      </form>
    </div>
  );
}
