import { Field, inputClass, textareaClass } from "@/components/app/ui";
import { SubmitButton } from "@/components/app/submit-button";
import type { T } from "@/lib/dict";
import { toDateInput, toDateTimeInput } from "@/lib/format";

export interface EncounterValues {
  id?: string;
  visitDate?: Date | string;
  chiefComplaint?: string;
  history?: string | null;
  examination?: string | null;
  diagnosis?: string;
  icd10?: string | null;
  plan?: string | null;
  notes?: string | null;
  followUpAt?: Date | string | null;
  vitals?: Record<string, string> | null;
}

export function EncounterForm({
  t,
  locale,
  action,
  values = {},
  submitLabel,
  patientField,
  doctorField,
}: {
  t: T;
  locale: string;
  action: (formData: FormData) => void | Promise<void>;
  values?: EncounterValues;
  submitLabel: string;
  patientField?: React.ReactNode;
  doctorField?: React.ReactNode;
}) {
  const v = values.vitals ?? {};
  return (
    <form action={action} className="space-y-4 rounded-xl bg-card p-5 ring-1 ring-foreground/10">
      <input type="hidden" name="locale" value={locale} />
      {values.id ? <input type="hidden" name="id" value={values.id} /> : null}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {patientField}
        {doctorField}
        <Field label={t("encounters.visitDate")}>
          <input type="datetime-local" name="visitDate" defaultValue={toDateTimeInput(values.visitDate ?? new Date())} className={inputClass} dir="ltr" />
        </Field>
        <Field label={t("encounters.chiefComplaint")} className="sm:col-span-2 lg:col-span-3">
          <input name="chiefComplaint" required defaultValue={values.chiefComplaint ?? ""} className={inputClass} />
        </Field>
        <Field label={t("encounters.history")} className="sm:col-span-2">
          <textarea name="history" rows={2} defaultValue={values.history ?? ""} className={textareaClass} />
        </Field>
        <Field label={t("encounters.examination")} className="sm:col-span-2 lg:col-span-1">
          <textarea name="examination" rows={2} defaultValue={values.examination ?? ""} className={textareaClass} />
        </Field>
        <Field label={t("encounters.diagnosis")} className="sm:col-span-2">
          <input name="diagnosis" required defaultValue={values.diagnosis ?? ""} className={inputClass} />
        </Field>
        <Field label={t("encounters.icd10")}>
          <input name="icd10" defaultValue={values.icd10 ?? ""} className={inputClass} dir="ltr" placeholder="J06.9" />
        </Field>
        <Field label={t("encounters.plan")} className="sm:col-span-2 lg:col-span-3">
          <textarea name="plan" rows={2} defaultValue={values.plan ?? ""} className={textareaClass} />
        </Field>
      </div>

      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{t("encounters.vitals")}</p>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
          <Field label={t("encounters.bp")}><input name="bp" defaultValue={v.bp ?? ""} className={inputClass} dir="ltr" placeholder="120/80" /></Field>
          <Field label={t("encounters.hr")}><input name="hr" defaultValue={v.hr ?? ""} className={inputClass} dir="ltr" placeholder="78" /></Field>
          <Field label={t("encounters.temp")}><input name="temp" defaultValue={v.temp ?? ""} className={inputClass} dir="ltr" placeholder="37.1" /></Field>
          <Field label={t("encounters.weight")}><input name="weight" defaultValue={v.weight ?? ""} className={inputClass} dir="ltr" placeholder="74" /></Field>
          <Field label={t("encounters.height")}><input name="height" defaultValue={v.height ?? ""} className={inputClass} dir="ltr" placeholder="172" /></Field>
          <Field label={t("encounters.spo2")}><input name="spo2" defaultValue={v.spo2 ?? ""} className={inputClass} dir="ltr" placeholder="98" /></Field>
          <Field label={t("encounters.glucose")}><input name="glucose" defaultValue={v.glucose ?? ""} className={inputClass} dir="ltr" placeholder="105" /></Field>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("encounters.followUp")}>
          <input type="date" name="followUpAt" defaultValue={toDateInput(values.followUpAt ?? null)} className={inputClass} dir="ltr" />
        </Field>
        <Field label={t("common.notes")}>
          <input name="notes" defaultValue={values.notes ?? ""} className={inputClass} />
        </Field>
      </div>

      <div className="flex justify-end">
        <SubmitButton>{submitLabel}</SubmitButton>
      </div>
    </form>
  );
}
