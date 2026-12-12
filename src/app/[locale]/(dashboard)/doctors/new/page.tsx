import { db } from "@/lib/db";
import { getT } from "@/lib/dict";
import { isLocale, pick } from "@/lib/locale";
import { requirePermission } from "@/lib/session";
import { Field, PageHeader, inputClass } from "@/components/app/ui";
import { SubmitButton } from "@/components/app/submit-button";
import { createDoctor } from "../actions";

export default async function NewDoctorPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const l = isLocale(locale) ? locale : "ar";
  const t = getT(l);
  await requirePermission(l, "doctors.write");
  const departments = await db.department.findMany({ orderBy: { name: "asc" } });

  return (
    <div>
      <PageHeader title={t("doctors.new")} subtitle={t("doctors.subtitle")} />
      <form action={createDoctor} className="max-w-3xl space-y-4 rounded-xl bg-card p-5 ring-1 ring-foreground/10">
        <input type="hidden" name="locale" value={l} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={`${t("common.name")} (EN)`}><input name="name" required className={inputClass} dir="ltr" /></Field>
          <Field label={`${t("common.name")} (AR)`}><input name="nameAr" className={inputClass} dir="rtl" /></Field>
          <Field label={`${t("doctors.specialty")} (EN)`}><input name="specialty" required className={inputClass} dir="ltr" /></Field>
          <Field label={`${t("doctors.specialty")} (AR)`}><input name="specialtyAr" className={inputClass} dir="rtl" /></Field>
          <Field label={t("doctors.department")}>
            <select name="departmentId" required className={inputClass}>
              <option value="">{t("common.select")}</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>{pick(l, d.nameAr, d.name)}</option>
              ))}
            </select>
          </Field>
          <Field label={t("doctors.fee")}><input type="number" step="0.01" name="fee" required className={inputClass} dir="ltr" /></Field>
          <Field label={t("common.phone")}><input name="phone" className={inputClass} dir="ltr" /></Field>
          <Field label={t("common.email")}><input type="email" name="email" className={inputClass} dir="ltr" /></Field>
          <Field label={t("doctors.room")}><input name="room" className={inputClass} /></Field>
        </div>
        <div className="flex justify-end"><SubmitButton>{t("common.save")}</SubmitButton></div>
      </form>
    </div>
  );
}
