import { db } from "@/lib/db";
import { getT, type MsgKey } from "@/lib/dict";
import { money } from "@/lib/format";
import { isLocale, pick } from "@/lib/locale";
import { requirePermission } from "@/lib/session";
import { Field, PageHeader, inputClass } from "@/components/app/ui";
import { SubmitButton } from "@/components/app/submit-button";
import { createLabOrder } from "../actions";

export default async function NewLabOrderPage({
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
  const user = await requirePermission(l, "labs.write");

  const encounter = sp.encounterId ? await db.encounter.findUnique({ where: { id: sp.encounterId } }) : null;
  const [patients, doctors, tests] = await Promise.all([
    db.patient.findMany({ where: { active: true }, orderBy: { name: "asc" } }),
    db.doctor.findMany({ where: { active: true }, orderBy: { name: "asc" } }),
    db.labTest.findMany({ orderBy: { category: "asc" } }),
  ]);

  const patientId = encounter?.patientId ?? sp.patientId ?? "";

  return (
    <div>
      <PageHeader title={t("labs.newOrder")} subtitle={t("labs.subtitle")} />
      <form action={createLabOrder} className="max-w-3xl space-y-4 rounded-xl bg-card p-5 ring-1 ring-foreground/10">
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
          <Field label={t("labs.priority")}>
            <select name="priority" className={inputClass}>
              {["ROUTINE", "URGENT", "STAT"].map((p) => (
                <option key={p} value={p}>{t(`labs.priority.${p}` as MsgKey)}</option>
              ))}
            </select>
          </Field>
        </div>

        <fieldset>
          <legend className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{t("labs.catalog")}</legend>
          <div className="grid gap-1.5 sm:grid-cols-2">
            {tests.map((test) => (
              <label key={test.id} className="flex items-center justify-between gap-2 rounded-lg border border-border px-3 py-2 text-sm hover:bg-muted/50">
                <span className="flex items-center gap-2">
                  <input type="checkbox" name="testId" value={test.id} className="size-4 accent-[var(--color-primary)]" />
                  <span>
                    {pick(l, test.nameAr, test.name)}
                    <span className="block text-[11px] text-muted-foreground">{test.category}</span>
                  </span>
                </span>
                <span className="text-xs tabular-nums text-muted-foreground">{money(test.price, l)}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="flex justify-end">
          <SubmitButton>{t("common.save")}</SubmitButton>
        </div>
      </form>
    </div>
  );
}
