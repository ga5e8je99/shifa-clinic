import Link from "next/link";
import { CalendarPlus, ChevronLeft, ChevronRight } from "lucide-react";
import { db } from "@/lib/db";
import { getT, type MsgKey } from "@/lib/dict";
import { date, num, time } from "@/lib/format";
import { isLocale, pick } from "@/lib/locale";
import { can } from "@/lib/permissions";
import { requirePermission } from "@/lib/session";
import { EmptyState, PageHeader, SimpleTable, StatusBadge, inputClass } from "@/components/app/ui";
import { setAppointmentStatus } from "./actions";

export const dynamic = "force-dynamic";

function toDay(value?: string) {
  const d = value ? new Date(`${value}T00:00:00`) : new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

export default async function AppointmentsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ date?: string; doctorId?: string; status?: string }>;
}) {
  const { locale } = await params;
  const sp = await searchParams;
  const l = isLocale(locale) ? locale : "ar";
  const t = getT(l);
  const user = await requirePermission(l, "appointments.read");

  const day = toDay(sp.date);
  const nextDay = new Date(day.getTime() + 86400000);
  const doctors = await db.doctor.findMany({ where: { active: true }, orderBy: { name: "asc" } });

  const where = {
    scheduledAt: { gte: day, lt: nextDay },
    ...(sp.doctorId ? { doctorId: sp.doctorId } : {}),
    ...(sp.status ? { status: sp.status as never } : {}),
  };

  const appointments = await db.appointment.findMany({
    where,
    include: { patient: true, doctor: true },
    orderBy: { scheduledAt: "asc" },
  });

  const prev = new Date(day.getTime() - 86400000).toISOString().slice(0, 10);
  const next = new Date(day.getTime() + 86400000).toISOString().slice(0, 10);
  const writable = can(user.role, "appointments.write");
  const qs = (d: string) => new URLSearchParams({ date: d, ...(sp.doctorId ? { doctorId: sp.doctorId } : {}) }).toString();

  const transitions: { status: string; label: string }[] = [
    { status: "CHECKED_IN", label: t("appointments.checkIn") },
    { status: "IN_PROGRESS", label: t("appointments.start") },
    { status: "COMPLETED", label: t("appointments.complete") },
    { status: "NO_SHOW", label: t("appointments.noShow") },
    { status: "CANCELLED", label: t("appointments.cancel") },
  ];

  return (
    <div>
      <PageHeader
        title={t("appointments.title")}
        subtitle={`${date(day, l)} · ${num(appointments.length, l)}`}
        actions={
          <div className="flex items-center gap-2">
            <Link href={`/${l}/appointments?${qs(prev)}`} className="rounded-lg border border-border p-1.5 hover:bg-muted"><ChevronLeft className="size-4 rtl:rotate-180" /></Link>
            <Link href={`/${l}/appointments?date=${new Date().toISOString().slice(0, 10)}`} className="rounded-lg border border-border px-2.5 py-1.5 text-xs hover:bg-muted">{t("common.today")}</Link>
            <Link href={`/${l}/appointments?${qs(next)}`} className="rounded-lg border border-border p-1.5 hover:bg-muted"><ChevronRight className="size-4 rtl:rotate-180" /></Link>
            {writable ? (
              <Link href={`/${l}/appointments/new`} className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90">
                <CalendarPlus className="size-3.5" /> {t("appointments.new")}
              </Link>
            ) : null}
          </div>
        }
      />

      <form className="mb-4 flex flex-wrap items-end gap-2" action={`/${l}/appointments`}>
        <input type="date" name="date" defaultValue={day.toISOString().slice(0, 10)} className={`${inputClass} w-40`} dir="ltr" />
        <select name="doctorId" defaultValue={sp.doctorId ?? ""} className={`${inputClass} w-48`}>
          <option value="">{t("common.all")} — {t("common.doctor")}</option>
          {doctors.map((d) => (
            <option key={d.id} value={d.id}>{pick(l, d.nameAr, d.name)}</option>
          ))}
        </select>
        <select name="status" defaultValue={sp.status ?? ""} className={`${inputClass} w-40`}>
          <option value="">{t("common.all")} — {t("common.status")}</option>
          {["SCHEDULED", "CHECKED_IN", "IN_PROGRESS", "COMPLETED", "CANCELLED", "NO_SHOW"].map((s) => (
            <option key={s} value={s}>{t(`status.${s}` as MsgKey)}</option>
          ))}
        </select>
        <button type="submit" className="h-9 rounded-lg border border-border px-3 text-sm hover:bg-muted">{t("common.filter")}</button>
      </form>

      {appointments.length ? (
        <SimpleTable head={[t("common.time"), t("common.patient"), t("common.doctor"), t("appointments.type"), t("common.status"), t("common.actions")]}>
          {appointments.map((a) => {
            const allowed = transitions.filter((tr) => {
              if (tr.status === "CHECKED_IN") return a.status === "SCHEDULED";
              if (tr.status === "IN_PROGRESS") return ["SCHEDULED", "CHECKED_IN"].includes(a.status);
              if (tr.status === "COMPLETED") return ["IN_PROGRESS", "CHECKED_IN"].includes(a.status);
              if (tr.status === "NO_SHOW") return a.status === "SCHEDULED";
              if (tr.status === "CANCELLED") return ["SCHEDULED", "CHECKED_IN"].includes(a.status);
              return false;
            });
            return (
              <tr key={a.id} className="hover:bg-muted/40">
                <td className="whitespace-nowrap px-3 py-2 text-xs font-semibold tabular-nums">{time(a.scheduledAt, l)}</td>
                <td className="px-3 py-2">
                  <Link href={`/${l}/patients/${a.patientId}`} className="text-xs font-medium hover:text-primary">{pick(l, a.patient.nameAr, a.patient.name)}</Link>
                  <span className="block font-mono text-[10px] text-muted-foreground" dir="ltr">{a.patient.mrn}</span>
                </td>
                <td className="px-3 py-2 text-xs">{pick(l, a.doctor.nameAr, a.doctor.name)}</td>
                <td className="px-3 py-2 text-xs text-muted-foreground">{t(`appointments.type.${a.type}` as MsgKey)}</td>
                <td className="px-3 py-2"><StatusBadge status={a.status} label={t(`status.${a.status}` as MsgKey)} /></td>
                <td className="px-3 py-2">
                  {writable && allowed.length ? (
                    <div className="flex flex-wrap gap-1">
                      {allowed.map((tr) => (
                        <form key={tr.status} action={setAppointmentStatus}>
                          <input type="hidden" name="locale" value={l} />
                          <input type="hidden" name="id" value={a.id} />
                          <input type="hidden" name="status" value={tr.status} />
                          <button type="submit" className="rounded border border-border px-1.5 py-0.5 text-[10px] font-medium hover:bg-muted">{tr.label}</button>
                        </form>
                      ))}
                    </div>
                  ) : (
                    <span className="text-[11px] text-muted-foreground">—</span>
                  )}
                </td>
              </tr>
            );
          })}
        </SimpleTable>
      ) : (
        <EmptyState label={t("appointments.noAppointments")} />
      )}
    </div>
  );
}
