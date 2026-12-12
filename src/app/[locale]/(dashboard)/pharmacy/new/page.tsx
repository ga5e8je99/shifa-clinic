import { getT } from "@/lib/dict";
import { isLocale } from "@/lib/locale";
import { requirePermission } from "@/lib/session";
import { Field, PageHeader, inputClass } from "@/components/app/ui";
import { SubmitButton } from "@/components/app/submit-button";
import { createDrug } from "../actions";

export default async function NewDrugPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const l = isLocale(locale) ? locale : "ar";
  const t = getT(l);
  await requirePermission(l, "pharmacy.write");

  return (
    <div>
      <PageHeader title={t("pharmacy.newDrug")} subtitle={t("pharmacy.subtitle")} />
      <form action={createDrug} className="max-w-3xl space-y-4 rounded-xl bg-card p-5 ring-1 ring-foreground/10">
        <input type="hidden" name="locale" value={l} />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Field label={`${t("pharmacy.drug")} (EN)`}><input name="name" required className={inputClass} dir="ltr" /></Field>
          <Field label={`${t("pharmacy.drug")} (AR)`}><input name="nameAr" className={inputClass} dir="rtl" /></Field>
          <Field label={t("pharmacy.sku")}><input name="sku" className={inputClass} dir="ltr" /></Field>
          <Field label={t("pharmacy.form")}>
            <select name="form" className={inputClass}>
              {["Tablet", "Capsule", "Syrup", "Injection", "Cream", "Drops", "Inhaler"].map((f) => (
                <option key={f} value={f}>{f}</option>
              ))}
            </select>
          </Field>
          <Field label={t("pharmacy.strength")}><input name="strength" className={inputClass} dir="ltr" placeholder="500 mg" /></Field>
          <Field label={t("pharmacy.supplier")}><input name="supplier" className={inputClass} /></Field>
          <Field label={t("common.price")}><input type="number" step="0.01" name="unitPrice" required className={inputClass} dir="ltr" /></Field>
          <Field label={t("pharmacy.cost")}><input type="number" step="0.01" name="costPrice" required className={inputClass} dir="ltr" /></Field>
          <Field label={t("pharmacy.stock")}><input type="number" name="stockQty" defaultValue={0} className={inputClass} dir="ltr" /></Field>
          <Field label={t("pharmacy.reorder")}><input type="number" name="reorderLevel" defaultValue={20} className={inputClass} dir="ltr" /></Field>
          <Field label={t("pharmacy.expiry")}><input type="date" name="expiryDate" className={inputClass} dir="ltr" /></Field>
        </div>
        <div className="flex justify-end"><SubmitButton>{t("common.save")}</SubmitButton></div>
      </form>
    </div>
  );
}
