import { db } from "@/lib/db";
import { getT, type MsgKey } from "@/lib/dict";
import { dateTime, money, toDateTimeInput } from "@/lib/format";
import { isLocale, type Locale } from "@/lib/locale";
import { requirePatient } from "@/lib/session";
import { EmptyState, Field, PageHeader, SimpleTable, StatusBadge, inputClass } from "@/components/app/ui";
import { SubmitButton } from "@/components/app/submit-button";
import { bookPatientAppointment, cancelPatientAppointment } from "./actions";

export const dynamic = "force-dynamic";

export default async function PortalAppointmentsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ status?: string; error?: string; doctorId?: string }>;
}) {
  const { locale } = await params;
  const { status, error, doctorId } = await searchParams;
  const l: Locale = isLocale(locale) ? locale : "ar";
  const t = getT(l);
  const user = await requirePatient(l);

  const [appointments, doctors] = await Promise.all([
    db.appointment.findMany({
      where: { patientId: user.patientId },
      include: { doctor: { include: { department: true } } },
      orderBy: { scheduledAt: "desc" },
    }),
    db.doctor.findMany({
      where: { active: true },
      include: { department: true },
      orderBy: { name: "asc" },
    }),
  ]);

  const defaultTime = new Date(Date.now() + 24 * 60 * 60 * 1000);
  defaultTime.setMinutes(0, 0, 0);

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader title={t("portal.nav.appointments")} subtitle={t("appointments.subtitle")} />

      {status === "booked" ? (
        <p className="rounded-lg bg-emerald-500/10 px-3 py-2 text-sm text-emerald-700 dark:text-emerald-400">
          {t("portal.bookingSuccess")}
        </p>
      ) : null}
      {status === "cancelled" ? (
        <p className="rounded-lg bg-amber-500/10 px-3 py-2 text-sm text-amber-700 dark:text-amber-400">
          {t("portal.cancelledSuccess")}
        </p>
      ) : null}
      {error ? (
        <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {t("portal.bookingError")}
        </p>
      ) : null}

      <section className="rounded-xl bg-card p-5 ring-1 ring-foreground/10">
        <h2 className="mb-4 text-sm font-semibold">{t("portal.bookAppointment")}</h2>
        {doctors.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("portal.noDoctors")}</p>
        ) : (
          <form action={bookPatientAppointment} className="space-y-4">
            <input type="hidden" name="locale" value={l} />
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Field label={t("common.doctor")}>
                <select name="doctorId" required defaultValue={doctorId ?? ""} className={inputClass}>
                  <option value="">{t("common.select")}</option>
                  {doctors.map((d) => (
                    <option key={d.id} value={d.id}>
                      {l === "ar" ? d.nameAr : d.name} · {l === "ar" ? d.specialtyAr : d.specialty} ({money(d.fee, l)})
                    </option>
                  ))}
                </select>
              </Field>
              <Field label={t("appointments.when")}>
                <input
                  type="datetime-local"
                  name="scheduledAt"
                  required
                  dir="ltr"
                  defaultValue={toDateTimeInput(defaultTime)}
                  className={inputClass}
                />
              </Field>
              <Field label={t("appointments.type")}>
                <select name="type" defaultValue="CONSULTATION" className={inputClass}>
                  {(["CONSULTATION", "FOLLOW_UP", "PROCEDURE", "TELEMEDICINE"] as const).map((tp) => (
                    <option key={tp} value={tp}>
                      {t(`appointments.type.${tp}` as MsgKey)}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label={t("appointments.reason")}>
                <input name="reason" maxLength={300} className={inputClass} />
              </Field>
            </div>
            <div className="flex justify-end">
              <SubmitButton>{t("portal.bookAppointment")}</SubmitButton>
            </div>
          </form>
        )}
      </section>

      <section>
        {appointments.length === 0 ? (
          <EmptyState label={t("appointments.noAppointments")} />
        ) : (
          <SimpleTable
            head={[
              t("appointments.when"),
              t("common.doctor"),
              t("doctors.specialty"),
              t("appointments.type"),
              t("appointments.reason"),
              t("common.status"),
              "",
            ]}
          >
            {appointments.map((a) => (
              <tr key={a.id} className="hover:bg-muted/40">
                <td className="whitespace-nowrap px-3 py-2.5 text-xs">{dateTime(a.scheduledAt, l)}</td>
                <td className="px-3 py-2.5 text-xs font-medium">
                  {l === "ar" ? a.doctor.nameAr : a.doctor.name}
                </td>
                <td className="px-3 py-2.5 text-xs text-muted-foreground">
                  {l === "ar" ? a.doctor.specialtyAr : a.doctor.specialty}
                </td>
                <td className="px-3 py-2.5 text-xs">{t(`appointments.type.${a.type}` as MsgKey)}</td>
                <td className="px-3 py-2.5 text-xs text-muted-foreground">{a.reason ?? "—"}</td>
                <td className="px-3 py-2.5">
                  <StatusBadge status={a.status} label={t(`status.${a.status}` as MsgKey)} />
                </td>
                <td className="px-3 py-2.5 text-end">
                  {a.status === "SCHEDULED" ? (
                    <form action={cancelPatientAppointment}>
                      <input type="hidden" name="locale" value={l} />
                      <input type="hidden" name="id" value={a.id} />
                      <button
                        type="submit"
                        className="rounded border border-destructive/40 px-2 py-1 text-[11px] font-medium text-destructive transition hover:bg-destructive/10"
                      >
                        {t("portal.cancelConfirm")}
                      </button>
                    </form>
                  ) : null}
                </td>
              </tr>
            ))}
          </SimpleTable>
        )}
      </section>
    </div>
  );
}
