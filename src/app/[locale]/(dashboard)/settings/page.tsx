import { db } from "@/lib/db";
import { getT, type MsgKey } from "@/lib/dict";
import { dateTime } from "@/lib/format";
import { isLocale } from "@/lib/locale";
import { can } from "@/lib/permissions";
import { requirePermission } from "@/lib/session";
import { Field, PageHeader, SimpleTable, StatusBadge, inputClass } from "@/components/app/ui";
import { SubmitButton } from "@/components/app/submit-button";
import { createUser, toggleUser, updateClinic } from "./actions";

export const dynamic = "force-dynamic";

export default async function SettingsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { locale } = await params;
  const { error } = await searchParams;
  const l = isLocale(locale) ? locale : "ar";
  const t = getT(l);
  const user = await requirePermission(l, "settings.read");
  const [clinic, users, doctors] = await Promise.all([
    db.clinic.findFirst(),
    db.user.findMany({ orderBy: { createdAt: "asc" } }),
    db.doctor.findMany({ where: { active: true }, orderBy: { name: "asc" } }),
  ]);
  const canWrite = can(user.role, "settings.write");

  return (
    <div className="space-y-5">
      <PageHeader title={t("settings.title")} subtitle={t("settings.subtitle")} />

      <section className="rounded-xl bg-card p-5 ring-1 ring-foreground/10">
        <h2 className="mb-4 text-sm font-semibold">{t("settings.clinic")}</h2>
        <form action={updateClinic} className="space-y-4">
          <input type="hidden" name="locale" value={l} />
          {clinic ? <input type="hidden" name="id" value={clinic.id} /> : null}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Field label={`${t("settings.clinicName")} (EN)`}><input name="name" required defaultValue={clinic?.name ?? ""} className={inputClass} dir="ltr" /></Field>
            <Field label={`${t("settings.clinicName")} (AR)`}><input name="nameAr" required defaultValue={clinic?.nameAr ?? ""} className={inputClass} dir="rtl" /></Field>
            <Field label={t("common.phone")}><input name="phone" required defaultValue={clinic?.phone ?? ""} className={inputClass} dir="ltr" /></Field>
            <Field label={t("common.email")}><input name="email" required defaultValue={clinic?.email ?? ""} className={inputClass} dir="ltr" /></Field>
            <Field label={t("settings.vat")}><input name="vatNumber" required defaultValue={clinic?.vatNumber ?? ""} className={inputClass} dir="ltr" /></Field>
            <Field label={t("settings.taxRate")}><input type="number" step="0.01" name="taxRate" required defaultValue={Number(clinic?.taxRate ?? 15)} className={inputClass} dir="ltr" /></Field>
            <Field label={`${t("patients.address")} (EN)`}><input name="address" required defaultValue={clinic?.address ?? ""} className={inputClass} dir="ltr" /></Field>
            <Field label={`${t("patients.address")} (AR)`}><input name="addressAr" required defaultValue={clinic?.addressAr ?? ""} className={inputClass} dir="rtl" /></Field>
            <Field label={t("patients.city")}><input name="city" required defaultValue={clinic?.city ?? ""} className={inputClass} /></Field>
          </div>
          {canWrite ? <div className="flex justify-end"><SubmitButton>{t("common.save")}</SubmitButton></div> : null}
        </form>
      </section>

      <section>
        <h2 className="mb-2 text-sm font-semibold">{t("settings.users")}</h2>
        <SimpleTable head={[t("common.name"), t("common.email"), t("settings.role"), t("settings.lastLogin"), t("common.status"), ""]}>
          {users.map((u) => (
            <tr key={u.id} className="hover:bg-muted/40">
              <td className="px-3 py-2 text-xs font-medium">{l === "ar" ? u.nameAr : u.name}</td>
              <td className="px-3 py-2 text-xs" dir="ltr">{u.email}</td>
              <td className="px-3 py-2 text-xs">{t(`roles.${u.role}` as MsgKey)}</td>
              <td className="whitespace-nowrap px-3 py-2 text-xs text-muted-foreground">{u.lastLoginAt ? dateTime(u.lastLoginAt, l) : "—"}</td>
              <td className="px-3 py-2">
                <StatusBadge status={u.active ? "ACTIVE" : "CANCELLED"} label={u.active ? t("settings.active") : t("settings.inactive")} />
              </td>
              <td className="px-3 py-2 text-end">
                {can(user.role, "users.write") && u.id !== user.id ? (
                  <form action={toggleUser}>
                    <input type="hidden" name="locale" value={l} />
                    <input type="hidden" name="id" value={u.id} />
                    <button type="submit" className="rounded border border-border px-1.5 py-0.5 text-[10px] hover:bg-muted">
                      {u.active ? t("settings.inactive") : t("settings.active")}
                    </button>
                  </form>
                ) : null}
              </td>
            </tr>
          ))}
        </SimpleTable>
      </section>

      {can(user.role, "users.write") ? (
        <section className="rounded-xl bg-card p-5 ring-1 ring-foreground/10">
          <h2 className="text-sm font-semibold">{t("settings.newUser")}</h2>
          <p className="mb-4 mt-1 text-xs text-muted-foreground">{t("settings.staffHint")}</p>
          {error === "email" ? <p className="mb-3 rounded-lg bg-destructive/10 px-3 py-2 text-xs text-destructive">{t("settings.emailExists")}</p> : null}
          <form action={createUser} className="space-y-4">
            <input type="hidden" name="locale" value={l} />
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <Field label={`${t("common.name")} (EN)`}><input name="name" required className={inputClass} dir="ltr" /></Field>
              <Field label={`${t("common.name")} (AR)`}><input name="nameAr" className={inputClass} dir="rtl" /></Field>
              <Field label={t("common.email")}><input type="email" name="email" required className={inputClass} dir="ltr" /></Field>
              <Field label={t("settings.password")}><input type="password" name="password" required minLength={6} className={inputClass} dir="ltr" /></Field>
              <Field label={t("settings.role")}>
                <select name="role" className={inputClass}>
                  {["ADMIN", "DOCTOR", "NURSE", "RECEPTION", "PHARMACIST", "LAB"].map((r) => (
                    <option key={r} value={r}>{t(`roles.${r}` as MsgKey)}</option>
                  ))}
                </select>
              </Field>
              {doctors.length > 0 ? (
                <Field label={t("settings.linkedDoctor")}>
                  <select name="doctorId" defaultValue="" className={inputClass}>
                    <option value="">{t("common.none")}</option>
                    {doctors.map((d) => (
                      <option key={d.id} value={d.id}>
                        {l === "ar" ? d.nameAr : d.name}
                      </option>
                    ))}
                  </select>
                </Field>
              ) : null}
            </div>
            <div className="flex justify-end"><SubmitButton>{t("settings.newUser")}</SubmitButton></div>
          </form>
        </section>
      ) : null}
    </div>
  );
}
