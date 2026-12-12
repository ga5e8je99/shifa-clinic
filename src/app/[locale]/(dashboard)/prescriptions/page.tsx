import Link from "next/link";
import { Plus } from "lucide-react";
import { db } from "@/lib/db";
import { getT, type MsgKey } from "@/lib/dict";
import { date, num } from "@/lib/format";
import { isLocale, pick } from "@/lib/locale";
import { can } from "@/lib/permissions";
import { requirePermission } from "@/lib/session";
import { EmptyState, PageHeader, SimpleTable, StatusBadge } from "@/components/app/ui";

export const dynamic = "force-dynamic";

export default async function PrescriptionsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ status?: string }>;
}) {
  const { locale } = await params;
  const { status } = await searchParams;
  const l = isLocale(locale) ? locale : "ar";
  const t = getT(l);
  const user = await requirePermission(l, "prescriptions.read");

  const prescriptions = await db.prescription.findMany({
    where: status ? { status: status as never } : {},
    include: { patient: true, doctor: true, _count: { select: { items: true } } },
    orderBy: { createdAt: "desc" },
    take: 60,
  });

  return (
    <div>
      <PageHeader
        title={t("prescriptions.title")}
        subtitle={`${num(prescriptions.length, l)}`}
        actions={
          can(user.role, "prescriptions.write") ? (
            <Link href={`/${l}/prescriptions/new`} className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90">
              <Plus className="size-3.5" /> {t("prescriptions.new")}
            </Link>
          ) : null
        }
      />

      <div className="mb-4 flex flex-wrap gap-1.5">
        {["", "ACTIVE", "DISPENSED", "PARTIAL", "CANCELLED"].map((s) => (
          <Link
            key={s || "all"}
            href={s ? `/${l}/prescriptions?status=${s}` : `/${l}/prescriptions`}
            className={`rounded-lg border px-2.5 py-1 text-xs ${status === s || (!status && !s) ? "border-primary/40 bg-primary/10 font-semibold text-primary" : "border-border text-muted-foreground hover:bg-muted"}`}
          >
            {s ? t(`status.${s}` as MsgKey) : t("common.all")}
          </Link>
        ))}
      </div>

      {prescriptions.length ? (
        <SimpleTable head={[t("prescriptions.code"), t("common.patient"), t("common.doctor"), t("prescriptions.items"), t("common.date"), t("common.status"), ""]}>
          {prescriptions.map((p) => (
            <tr key={p.id} className="hover:bg-muted/40">
              <td className="whitespace-nowrap px-3 py-2 font-mono text-xs font-semibold" dir="ltr">{p.code}</td>
              <td className="px-3 py-2 text-xs">{pick(l, p.patient.nameAr, p.patient.name)}</td>
              <td className="px-3 py-2 text-xs">{pick(l, p.doctor.nameAr, p.doctor.name)}</td>
              <td className="px-3 py-2 text-xs tabular-nums">{p._count.items}</td>
              <td className="whitespace-nowrap px-3 py-2 text-xs">{date(p.createdAt, l)}</td>
              <td className="px-3 py-2"><StatusBadge status={p.status} label={t(`status.${p.status}` as MsgKey)} /></td>
              <td className="px-3 py-2 text-end"><Link href={`/${l}/prescriptions/${p.id}`} className="text-xs font-medium text-primary hover:underline">{t("common.view")}</Link></td>
            </tr>
          ))}
        </SimpleTable>
      ) : (
        <EmptyState label={t("prescriptions.noItems")} />
      )}
    </div>
  );
}
