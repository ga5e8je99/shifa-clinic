import { Field, inputClass, textareaClass } from "@/components/app/ui";
import { SubmitButton } from "@/components/app/submit-button";
import type { T } from "@/lib/dict";
import { toDateInput } from "@/lib/format";

export interface PatientFormValues {
  id?: string;
  name?: string;
  nameAr?: string;
  gender?: string;
  dateOfBirth?: Date | string | null;
  phone?: string;
  email?: string | null;
  nationalId?: string | null;
  address?: string | null;
  city?: string | null;
  bloodType?: string | null;
  allergies?: string | null;
  chronicConditions?: string | null;
  insuranceProvider?: string | null;
  insuranceNumber?: string | null;
  emergencyName?: string | null;
  emergencyPhone?: string | null;
}

const BLOOD_TYPES = ["A_POS", "A_NEG", "B_POS", "B_NEG", "AB_POS", "AB_NEG", "O_POS", "O_NEG"];

export function PatientForm({
  t,
  locale,
  action,
  values = {},
  submitLabel,
}: {
  t: T;
  locale: string;
  action: (formData: FormData) => void | Promise<void>;
  values?: PatientFormValues;
  submitLabel: string;
}) {
  return (
    <form action={action} className="max-w-4xl space-y-4 rounded-xl bg-card p-5 ring-1 ring-foreground/10">
      <input type="hidden" name="locale" value={locale} />
      {values.id ? <input type="hidden" name="id" value={values.id} /> : null}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Field label={`${t("common.name")} (EN)`}>
          <input name="name" required defaultValue={values.name ?? ""} className={inputClass} dir="ltr" />
        </Field>
        <Field label={`${t("common.name")} (AR)`}>
          <input name="nameAr" defaultValue={values.nameAr ?? ""} className={inputClass} dir="rtl" />
        </Field>
        <Field label={t("patients.gender")}>
          <select name="gender" defaultValue={values.gender ?? "MALE"} className={inputClass}>
            <option value="MALE">{t("patients.male")}</option>
            <option value="FEMALE">{t("patients.female")}</option>
          </select>
        </Field>
        <Field label={t("patients.dob")}>
          <input type="date" name="dateOfBirth" required defaultValue={toDateInput(values.dateOfBirth ?? null)} className={inputClass} dir="ltr" />
        </Field>
        <Field label={t("common.phone")}>
          <input name="phone" required defaultValue={values.phone ?? ""} className={inputClass} dir="ltr" placeholder="+9665xxxxxxxx" />
        </Field>
        <Field label={t("common.email")}>
          <input type="email" name="email" defaultValue={values.email ?? ""} className={inputClass} dir="ltr" />
        </Field>
        <Field label={t("patients.nationalId")}>
          <input name="nationalId" defaultValue={values.nationalId ?? ""} className={inputClass} dir="ltr" />
        </Field>
        <Field label={t("patients.bloodType")}>
          <select name="bloodType" defaultValue={values.bloodType ?? ""} className={inputClass}>
            <option value="">{t("common.none")}</option>
            {BLOOD_TYPES.map((b) => (
              <option key={b} value={b}>{b.replace("_POS", "+").replace("_NEG", "-")}</option>
            ))}
          </select>
        </Field>
        <Field label={t("patients.city")}>
          <input name="city" defaultValue={values.city ?? ""} className={inputClass} />
        </Field>
        <Field label={t("patients.insurance")}>
          <input name="insuranceProvider" defaultValue={values.insuranceProvider ?? ""} className={inputClass} />
        </Field>
        <Field label={t("patients.insuranceNumber")}>
          <input name="insuranceNumber" defaultValue={values.insuranceNumber ?? ""} className={inputClass} dir="ltr" />
        </Field>
        <Field label={t("patients.emergency")}>
          <input name="emergencyName" defaultValue={values.emergencyName ?? ""} className={inputClass} />
        </Field>
        <Field label={t("common.phone")}>
          <input name="emergencyPhone" defaultValue={values.emergencyPhone ?? ""} className={inputClass} dir="ltr" />
        </Field>
        <Field label={t("patients.address")} className="sm:col-span-2">
          <input name="address" defaultValue={values.address ?? ""} className={inputClass} />
        </Field>
        <Field label={t("patients.allergies")}>
          <input name="allergies" defaultValue={values.allergies ?? ""} className={inputClass} />
        </Field>
        <Field label={t("patients.chronic")} className="sm:col-span-2">
          <textarea name="chronicConditions" rows={2} defaultValue={values.chronicConditions ?? ""} className={textareaClass} />
        </Field>
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <SubmitButton>{submitLabel}</SubmitButton>
      </div>
    </form>
  );
}
