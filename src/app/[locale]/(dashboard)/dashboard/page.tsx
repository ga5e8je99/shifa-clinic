import Link from "next/link";
import { CalendarClock, FlaskConical, Pill, TrendingUp, UserRound, Users } from "lucide-react";
import { db } from "@/lib/db";
import { getT, type MsgKey } from "@/lib/dict";
import { isLocale } from "@/lib/locale";
import { money, num, time } from "@/lib/format";
import { requireUser } from "@/lib/session";
import { pick } from "@/lib/locale";
import { EmptyState, PageHeader, StatCard, StatusBadge } from "@/components/app/ui";
import { BarsChart, DonutChart, TrendChart } from "@/components/charts/charts";

export const dynamic = "force-dynamic";

function startOfDay(d = new Date()) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

export default async function DashboardPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const l = isLocale(locale) ? locale : "ar";
  const t = getT(l);
  const user = await requireUser(l);

  const today = startOfDay();
  const tomorrow = new Date(today.getTime() + 86400000);
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
  const fortnightAgo = new Date(today.getTime() - 13 * 86400000);
  const sixMonthsAgo = new Date(today.getFullYear(), today.getMonth() - 5, 1);

  const [todayAppointments, waiting, patientCount, monthPayments, lowStockDrugs, pendingLabs, schedule, recentAppointments, recentPayments, statusGroups] =
    await Promise.all([
      db.appointment.count({ where: { scheduledAt: { gte: today, lt: tomorrow } } }),
      db.appointment.count({ where: { scheduledAt: { gte: today, lt: tomorrow }, status: "CHECKED_IN" } }),
      db.patient.count(),
      db.payment.aggregate({ _sum: { amount: true }, where: { paidAt: { gte: monthStart } } }),
      db.drug.findMany({ where: { active: true }, orderBy: { stockQty: "asc" }, take: 5 }),
      db.labOrder.count({ where: { status: { in: ["ORDERED", "COLLECTED", "IN_PROGRESS"] } } }),
      db.appointment.findMany({
        where: { scheduledAt: { gte: today, lt: tomorrow } },
        include: { patient: true, doctor: true },
        orderBy: { scheduledAt: "asc" },
        take: 8,
      }),
      db.appointment.findMany({ where: { scheduledAt: { gte: fortnightAgo } }, select: { scheduledAt: true } }),
      db.payment.findMany({ where: { paidAt: { gte: sixMonthsAgo } }, select: { paidAt: true, amount: true } }),
      db.appointment.groupBy({ by: ["status"], _count: true, where: { scheduledAt: { gte: monthStart } } }),
    ]);

  const lowStockCount = await db.drug.count({ where: { active: true, stockQty: { lt: 20 } } });
  const monthRevenue = Number(monthPayments._sum.amount ?? 0);

  const dayFmt = new Intl.DateTimeFormat(l === "ar" ? "ar-SA" : "en-US", { day: "2-digit", month: "short" });
  const monthFmt = new Intl.DateTimeFormat(l === "ar" ? "ar-SA" : "en-US", { month: "short" });

  const apptSeries: Record<string, string | number>[] = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date(today.getTime() - i * 86400000);
    const next = new Date(d.getTime() + 86400000);
    const count = recentAppointments.filter((a) => a.scheduledAt >= d && a.scheduledAt < next).length;
    apptSeries.push({ label: dayFmt.format(d), appointments: count });
  }

  const revenueSeries: Record<string, string | number>[] = [];
  for (let i = 5; i >= 0; i--) {
    const start = new Date(today.getFullYear(), today.getMonth() - i, 1);
    const end = new Date(today.getFullYear(), today.getMonth() - i + 1, 1);
    const sum = recentPayments.filter((p) => p.paidAt >= start && p.paidAt < end).reduce((acc, p) => acc + Number(p.amount), 0);
    revenueSeries.push({ label: monthFmt.format(start), revenue: Math.round(sum) });
  }

  const statusData = statusGroups.map((g) => ({ name: t(`status.${g.status}` as MsgKey), value: g._count }));

  const quick = [
    { href: `/${l}/appointments/new`, label: t("dashboard.newAppointment") },
    { href: `/${l}/patients/new`, label: t("dashboard.newPatient") },
    { href: `/${l}/invoices/new`, label: t("dashboard.newInvoice") },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title={t("dashboard.title")}
        subtitle={`${t("dashboard.subtitle")} · ${l === "ar" ? user.nameAr : user.name}`}
        actions={
          <div className="flex flex-wrap gap-2">
            {quick.map((q) => (
              <Link key={q.href} href={q.href} className="rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-medium transition hover:border-primary/40 hover:text-primary">
                {q.label}
              </Link>
            ))}
          </div>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
        <StatCard label={t("dashboard.kpi.todayAppointments")} value={num(todayAppointments, l)} icon={<CalendarClock className="size-4" />} tone="info" />
        <StatCard label={t("dashboard.kpi.waiting")} value={num(waiting, l)} icon={<Users className="size-4" />} tone="warning" />
        <StatCard label={t("dashboard.kpi.patients")} value={num(patientCount, l)} icon={<UserRound className="size-4" />} />
        <StatCard label={t("dashboard.kpi.revenueMonth")} value={money(monthRevenue, l)} icon={<TrendingUp className="size-4" />} tone="success" />
        <StatCard label={t("dashboard.kpi.lowStock")} value={num(lowStockCount, l)} icon={<Pill className="size-4" />} tone="danger" />
        <StatCard label={t("dashboard.kpi.pendingLabs")} value={num(pendingLabs, l)} icon={<FlaskConical className="size-4" />} tone="warning" />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-xl bg-card p-4 ring-1 ring-foreground/10 lg:col-span-2">
          <p className="mb-3 text-sm font-semibold">{t("dashboard.chart.appointments")}</p>
          <TrendChart data={apptSeries} xKey="label" series={[{ key: "appointments", label: t("dashboard.kpi.todayAppointments") }]} />
        </div>
        <div className="rounded-xl bg-card p-4 ring-1 ring-foreground/10">
          <p className="mb-3 text-sm font-semibold">{t("dashboard.chart.status")}</p>
          {statusData.length ? <DonutChart data={statusData} /> : <EmptyState label={t("common.empty")} />}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-xl bg-card p-4 ring-1 ring-foreground/10">
          <p className="mb-3 text-sm font-semibold">{t("dashboard.chart.revenue")}</p>
          <BarsChart data={revenueSeries} xKey="label" series={[{ key: "revenue", label: t("dashboard.kpi.revenueMonth") }]} />
        </div>

        <div className="rounded-xl bg-card p-4 ring-1 ring-foreground/10">
          <div className="mb-3 flex items-center justify-between">
            <p className="text-sm font-semibold">{t("dashboard.todaySchedule")}</p>
            <Link href={`/${l}/appointments`} className="text-xs text-primary hover:underline">{t("common.view")}</Link>
          </div>
          {schedule.length ? (
            <ul className="space-y-2">
              {schedule.map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-2 rounded-lg border border-border px-2.5 py-2">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold">{pick(l, a.patient.nameAr, a.patient.name)}</p>
                    <p className="truncate text-[11px] text-muted-foreground">{pick(l, a.doctor.nameAr, a.doctor.name)}</p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <span className="text-[11px] font-medium tabular-nums">{time(a.scheduledAt, l)}</span>
                    <StatusBadge status={a.status} label={t(`status.${a.status}` as MsgKey)} />
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState label={t("dashboard.noSchedule")} />
          )}
        </div>

        <div className="space-y-4">
          <div className="rounded-xl bg-card p-4 ring-1 ring-foreground/10">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-sm font-semibold">{t("dashboard.lowStockList")}</p>
              <Link href={`/${l}/pharmacy`} className="text-xs text-primary hover:underline">{t("common.view")}</Link>
            </div>
            {lowStockDrugs.length ? (
              <ul className="space-y-1.5">
                {lowStockDrugs.map((d) => (
                  <li key={d.id} className="flex items-center justify-between gap-2 text-xs">
                    <span className="truncate">{pick(l, d.nameAr, d.name)}</span>
                    <span className={`shrink-0 font-semibold tabular-nums ${d.stockQty === 0 ? "text-destructive" : "text-amber-600"}`}>{num(d.stockQty, l)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-muted-foreground">{t("pharmacy.allStocked")}</p>
            )}
          </div>
          <div className="rounded-xl bg-card p-4 ring-1 ring-foreground/10">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-sm font-semibold">{t("dashboard.pendingLabsList")}</p>
              <Link href={`/${l}/labs`} className="text-xs text-primary hover:underline">{t("common.view")}</Link>
            </div>
            <p className="text-2xl font-bold tabular-nums">{num(pendingLabs, l)}</p>
            <p className="text-[11px] text-muted-foreground">{t("labs.title")}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
