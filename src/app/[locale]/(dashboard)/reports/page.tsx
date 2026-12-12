import { db } from "@/lib/db";
import { getT, type MsgKey } from "@/lib/dict";
import { money, num } from "@/lib/format";
import { isLocale, pick } from "@/lib/locale";
import { requirePermission } from "@/lib/session";
import { EmptyState, PageHeader, StatCard } from "@/components/app/ui";
import { BarsChart, DonutChart, TrendChart } from "@/components/charts/charts";

export const dynamic = "force-dynamic";

export default async function ReportsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const l = isLocale(locale) ? locale : "ar";
  const t = getT(l);
  await requirePermission(l, "reports.read");

  const today = new Date();
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
  const sixMonthsAgo = new Date(today.getFullYear(), today.getMonth() - 5, 1);
  const monthFmt = new Intl.DateTimeFormat(l === "ar" ? "ar-SA" : "en-US", { month: "short" });

  const [payments, patients, diagnoses, drugsUsed, statusGroups, doctors, encounterCount, invoiceTotals] = await Promise.all([
    db.payment.findMany({ where: { paidAt: { gte: sixMonthsAgo } }, select: { paidAt: true, amount: true } }),
    db.patient.findMany({ where: { createdAt: { gte: sixMonthsAgo } }, select: { createdAt: true } }),
    db.encounter.groupBy({ by: ["diagnosis"], _count: { _all: true }, orderBy: { _count: { diagnosis: "desc" } }, take: 8 }),
    db.stockMovement.groupBy({ by: ["drugId"], where: { type: "OUT" }, _sum: { quantity: true }, orderBy: { _sum: { quantity: "desc" } }, take: 8 }),
    db.appointment.groupBy({ by: ["status"], _count: { _all: true }, where: { scheduledAt: { gte: sixMonthsAgo } } }),
    db.doctor.findMany({ include: { _count: { select: { appointments: true, encounters: true } } } }),
    db.encounter.count({ where: { visitDate: { gte: monthStart } } }),
    db.invoice.aggregate({ _sum: { total: true, paidAmount: true }, where: { status: { not: "CANCELLED" } } }),
  ]);

  const drugNames = await db.drug.findMany({ where: { id: { in: drugsUsed.map((d) => d.drugId) } } });
  const drugName = (id: string) => {
    const d = drugNames.find((x) => x.id === id);
    return d ? pick(l, d.nameAr, d.name) : id;
  };

  const revenueSeries: Record<string, string | number>[] = [];
  const patientSeries: Record<string, string | number>[] = [];
  for (let i = 5; i >= 0; i--) {
    const start = new Date(today.getFullYear(), today.getMonth() - i, 1);
    const end = new Date(today.getFullYear(), today.getMonth() - i + 1, 1);
    revenueSeries.push({
      label: monthFmt.format(start),
      revenue: Math.round(payments.filter((p) => p.paidAt >= start && p.paidAt < end).reduce((a, p) => a + Number(p.amount), 0)),
    });
    patientSeries.push({
      label: monthFmt.format(start),
      patients: patients.filter((p) => p.createdAt >= start && p.createdAt < end).length,
    });
  }

  const statusData = statusGroups.map((g) => ({ name: t(`status.${g.status}` as MsgKey), value: g._count._all }));
  const diagnosisData = diagnoses.map((d) => ({ label: d.diagnosis.slice(0, 22), count: d._count._all }));
  const drugData = drugsUsed.map((d) => ({ label: drugName(d.drugId).slice(0, 18), qty: d._sum.quantity ?? 0 }));
  const workload = doctors
    .map((d) => ({ label: pick(l, d.nameAr, d.name).replace("د. ", "").slice(0, 16), appointments: d._count.appointments }))
    .sort((a, b) => b.appointments - a.appointments)
    .slice(0, 8);

  return (
    <div className="space-y-5">
      <PageHeader title={t("reports.title")} subtitle={`${t("reports.subtitle")} · ${t("reports.last6Months")}`} />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label={t("reports.totalRevenue")} value={money(invoiceTotals._sum.total ?? 0, l)} tone="info" />
        <StatCard label={t("reports.collected")} value={money(invoiceTotals._sum.paidAmount ?? 0, l)} tone="success" />
        <StatCard label={t("reports.visits")} value={num(encounterCount, l)} hint={t("reports.last6Months")} />
        <StatCard label={t("patients.title")} value={num(patients.length, l)} hint={t("reports.last6Months")} />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-xl bg-card p-4 ring-1 ring-foreground/10 lg:col-span-2">
          <p className="mb-3 text-sm font-semibold">{t("reports.revenueByMonth")}</p>
          <TrendChart data={revenueSeries} xKey="label" series={[{ key: "revenue", label: t("reports.collected") }]} />
        </div>
        <div className="rounded-xl bg-card p-4 ring-1 ring-foreground/10">
          <p className="mb-3 text-sm font-semibold">{t("reports.appointmentsByStatus")}</p>
          {statusData.length ? <DonutChart data={statusData} /> : <EmptyState label={t("reports.noData")} />}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl bg-card p-4 ring-1 ring-foreground/10">
          <p className="mb-3 text-sm font-semibold">{t("reports.patientsByMonth")}</p>
          <BarsChart data={patientSeries} xKey="label" series={[{ key: "patients", label: t("patients.title") }]} />
        </div>
        <div className="rounded-xl bg-card p-4 ring-1 ring-foreground/10">
          <p className="mb-3 text-sm font-semibold">{t("reports.doctorWorkload")}</p>
          {workload.length ? <BarsChart data={workload} xKey="label" series={[{ key: "appointments", label: t("appointments.title") }]} vertical /> : <EmptyState label={t("reports.noData")} />}
        </div>
        <div className="rounded-xl bg-card p-4 ring-1 ring-foreground/10">
          <p className="mb-3 text-sm font-semibold">{t("reports.topDiagnoses")}</p>
          {diagnosisData.length ? <BarsChart data={diagnosisData} xKey="label" series={[{ key: "count", label: t("encounters.diagnosis") }]} vertical /> : <EmptyState label={t("reports.noData")} />}
        </div>
        <div className="rounded-xl bg-card p-4 ring-1 ring-foreground/10">
          <p className="mb-3 text-sm font-semibold">{t("reports.topDrugs")}</p>
          {drugData.length ? <BarsChart data={drugData} xKey="label" series={[{ key: "qty", label: t("common.quantity") }]} vertical /> : <EmptyState label={t("reports.noData")} />}
        </div>
      </div>
    </div>
  );
}
