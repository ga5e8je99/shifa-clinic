import Link from "next/link";
import { Plus } from "lucide-react";
import { db } from "@/lib/db";
import { getT } from "@/lib/dict";
import { money, num } from "@/lib/format";
import { isLocale, pick } from "@/lib/locale";
import { can } from "@/lib/permissions";
import { requirePermission } from "@/lib/session";
import { EmptyState, PageHeader, SimpleTable } from "@/components/app/ui";

export const dynamic = "force-dynamic";

export default async function DoctorsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const l = isLocale(locale) ? locale : "ar";
  const t = getT(l);
  const user = await requirePermission(l, "doctors.read");

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today.getTime() + 86400000);

  const doctors = await db.doctor.findMany({
    include: { department: true, appointments: { where: { scheduledAt: { gte: today, lt: tomorrow } } } },
    orderBy: { name: "asc" },
  });

  return (
    <div>
      <PageHeader
        title={t("doctors.title")}
        subtitle={`${num(doctors.length, l)} · ${t("doctors.subtitle")}`}
        actions={
          can(user.role, "doctors.write") ? (
            <Link href={`/${l}/doctors/new`} className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90">
              <Plus className="size-3.5" /> {t("doctors.new")}
            </Link>
          ) : null
        }
      />

      {doctors.length ? (
        <SimpleTable head={[t("doctors.code"), t("common.name"), t("doctors.specialty"), t("doctors.department"), t("doctors.fee"), t("doctors.todayAppointments"), t("doctors.room")]}>
          {doctors.map((d) => (
            <tr key={d.id} className="hover:bg-muted/40">
              <td className="whitespace-nowrap px-3 py-2 font-mono text-[11px] text-muted-foreground" dir="ltr">{d.code}</td>
              <td className="px-3 py-2">
                <p className="text-xs font-medium">{pick(l, d.nameAr, d.name)}</p>
                <p className="text-[11px] text-muted-foreground" dir="ltr">{d.email}</p>
              </td>
              <td className="px-3 py-2 text-xs">{pick(l, d.specialtyAr, d.specialty)}</td>
              <td className="px-3 py-2 text-xs text-muted-foreground">{pick(l, d.department.nameAr, d.department.name)}</td>
              <td className="whitespace-nowrap px-3 py-2 text-xs tabular-nums">{money(d.fee, l)}</td>
              <td className="px-3 py-2 text-xs tabular-nums">{num(d.appointments.length, l)}</td>
              <td className="px-3 py-2 text-xs text-muted-foreground">{d.room ?? "—"}</td>
            </tr>
          ))}
        </SimpleTable>
      ) : (
        <EmptyState label={t("doctors.noDoctors")} />
      )}
    </div>
  );
}
