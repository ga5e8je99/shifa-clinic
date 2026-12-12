import { db } from "@/lib/db";
import { getT } from "@/lib/dict";
import { isLocale, pick } from "@/lib/locale";
import { requirePermission } from "@/lib/session";
import { Field, PageHeader, inputClass, textareaClass } from "@/components/app/ui";
import { SubmitButton } from "@/components/app/submit-button";
import { createInvoice } from "../actions";
import { InvoiceItemsEditor } from "./items-editor";

export default async function NewInvoicePage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ patientId?: string; encounterId?: string }>;
}) {
  const { locale } = await params;
  const sp = await searchParams;
  const l = isLocale(locale) ? locale : "ar";
  const t = getT(l);
  await requirePermission(l, "invoices.write");

  const encounter = sp.encounterId ? await db.encounter.findUnique({ where: { id: sp.encounterId }, include: { doctor: true } }) : null;
  const [patients, clinic] = await Promise.all([
    db.patient.findMany({ where: { active: true }, orderBy: { name: "asc" } }),
    db.clinic.findFirst(),
  ]);

  const patientId = encounter?.patientId ?? sp.patientId ?? "";
  const fee = encounter ? Number(encounter.doctor.fee) : 0;

  return (
    <div>
      <PageHeader title={t("invoices.new")} subtitle={t("invoices.subtitle")} />
      <form action={createInvoice} className="max-w-4xl space-y-4 rounded-xl bg-card p-5 ring-1 ring-foreground/10">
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
          <Field label={t("invoices.discount")}>
            <input type="number" name="discount" min={0} step="0.01" defaultValue={0} className={inputClass} dir="ltr" />
          </Field>
        </div>

        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{t("invoices.items")}</p>
          <InvoiceItemsEditor
            labels={{
              description: t("invoices.description"),
              descriptionAr: t("invoices.description"),
              quantity: t("common.quantity"),
              price: t("common.price"),
              add: t("invoices.addItem"),
            }}
            initial={[{ description: "Consultation", descriptionAr: "كشف طبي", quantity: 1, unitPrice: fee }]}
          />
        </div>

        <Field label={t("common.notes")}>
          <textarea name="notes" rows={2} className={textareaClass} />
        </Field>

        <p className="text-[11px] text-muted-foreground">
          {t("invoices.tax")}: {Number(clinic?.taxRate ?? 15)}%
        </p>

        <div className="flex justify-end">
          <SubmitButton>{t("common.save")}</SubmitButton>
        </div>
      </form>
    </div>
  );
}
