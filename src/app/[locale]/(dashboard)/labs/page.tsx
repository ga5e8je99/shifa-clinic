import Link from "next/link";
import { Plus } from "lucide-react";
import { db } from "@/lib/db";
import { getT, type MsgKey } from "@/lib/dict";
import { dateTime, num } from "@/lib/format";
import { isLocale, pick } from "@/lib/locale";
import { can } from "@/lib/permissions";
import { requirePermission } from "@/lib/session";
import { EmptyState, PageHeader, SimpleTable, StatusBadge } from "@/components/app/ui";

export const dynamic = "force-dynamic";

export default async function LabsPage({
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
  const user = await requirePermission(l, "labs.read");

  const orders = await db.labOrder.findMany({
    where: status ? { status: status as never } : {},
    include: { patient: true, doctor: true, test: true },
    orderBy: { orderedAt: "desc" },
    take: 80,
  });

  return (
    <div>
      <PageHeader
        title={t("labs.title")}
        subtitle={`${num(orders.length, l)}`}
        actions={
          can(user.role, "labs.write") ? (
            <Link href={`/${l}/labs/new`} className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90">
              <Plus className="size-3.5" /> {t("labs.newOrder")}
            </Link>
          ) : null
        }
      />

      <div className="mb-4 flex flex-wrap gap-1.5">
        {["", "ORDERED", "COLLECTED", "IN_PROGRESS", "COMPLETED", "CANCELLED"].map((s) => (
          <Link
            key={s || "all"}
            href={s ? `/${l}/labs?status=${s}` : `/${l}/labs`}
            className={`rounded-lg border px-2.5 py-1 text-xs ${status === s || (!status && !s) ? "border-primary/40 bg-primary/10 font-semibold text-primary" : "border-border text-muted-foreground hover:bg-muted"}`}
          >
            {s ? t(`status.${s}` as MsgKey) : t("common.all")}
          </Link>
        ))}
      </div>

      {orders.length ? (
        <SimpleTable head={[t("labs.code"), t("labs.test"), t("common.patient"), t("labs.priority"), t("labs.orderedAt"), t("common.status"), t("labs.result"), ""]}>
          {orders.map((o) => (
            <tr key={o.id} className="hover:bg-muted/40">
              <td className="whitespace-nowrap px-3 py-2 font-mono text-xs" dir="ltr">{o.code}</td>
              <td className="px-3 py-2 text-xs font-medium">{pick(l, o.test.nameAr, o.test.name)}</td>
              <td className="px-3 py-2 text-xs">{pick(l, o.patient.nameAr, o.patient.name)}</td>
              <td className="px-3 py-2 text-xs">{t(`labs.priority.${o.priority}` as MsgKey)}</td>
              <td className="whitespace-nowrap px-3 py-2 text-xs">{dateTime(o.orderedAt, l)}</td>
              <td className="px-3 py-2"><StatusBadge status={o.status} label={t(`status.${o.status}` as MsgKey)} /></td>
              <td className="max-w-40 truncate px-3 py-2 text-xs" dir="ltr">{o.resultValue ?? "—"}</td>
              <td className="px-3 py-2 text-end"><Link href={`/${l}/labs/${o.id}`} className="text-xs font-medium text-primary hover:underline">{t("common.view")}</Link></td>
            </tr>
          ))}
        </SimpleTable>
      ) : (
        <EmptyState label={t("labs.noOrders")} />
      )}
    </div>
  );
}
