import Link from "next/link";
import { Plus } from "lucide-react";
import { db } from "@/lib/db";
import { getT, type MsgKey } from "@/lib/dict";
import { date, money, num } from "@/lib/format";
import { isLocale, pick } from "@/lib/locale";
import { can } from "@/lib/permissions";
import { requirePermission } from "@/lib/session";
import { EmptyState, PageHeader, SimpleTable, StatusBadge } from "@/components/app/ui";

export const dynamic = "force-dynamic";

export default async function InvoicesPage({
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
  const user = await requirePermission(l, "invoices.read");

  const [invoices, totals] = await Promise.all([
    db.invoice.findMany({
      where: status ? { status: status as never } : {},
      include: { patient: true },
      orderBy: { issuedAt: "desc" },
      take: 80,
    }),
    db.invoice.aggregate({ _sum: { total: true, paidAmount: true }, where: { status: { not: "CANCELLED" } } }),
  ]);

  return (
    <div>
      <PageHeader
        title={t("invoices.title")}
        subtitle={`${money(totals._sum.total ?? 0, l)} · ${t("invoices.paid")} ${money(totals._sum.paidAmount ?? 0, l)}`}
        actions={
          can(user.role, "invoices.write") ? (
            <Link href={`/${l}/invoices/new`} className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90">
              <Plus className="size-3.5" /> {t("invoices.new")}
            </Link>
          ) : null
        }
      />

      <div className="mb-4 flex flex-wrap gap-1.5">
        {["", "UNPAID", "PARTIAL", "PAID", "CANCELLED"].map((s) => (
          <Link
            key={s || "all"}
            href={s ? `/${l}/invoices?status=${s}` : `/${l}/invoices`}
            className={`rounded-lg border px-2.5 py-1 text-xs ${status === s || (!status && !s) ? "border-primary/40 bg-primary/10 font-semibold text-primary" : "border-border text-muted-foreground hover:bg-muted"}`}
          >
            {s ? t(`status.${s}` as MsgKey) : t("common.all")}
          </Link>
        ))}
      </div>

      {invoices.length ? (
        <SimpleTable head={[t("invoices.number"), t("common.patient"), t("invoices.issued"), t("invoices.total"), t("invoices.paid"), t("invoices.balance"), t("common.status"), ""]}>
          {invoices.map((inv) => (
            <tr key={inv.id} className="hover:bg-muted/40">
              <td className="whitespace-nowrap px-3 py-2 font-mono text-xs font-semibold" dir="ltr">{inv.number}</td>
              <td className="px-3 py-2 text-xs">{pick(l, inv.patient.nameAr, inv.patient.name)}</td>
              <td className="whitespace-nowrap px-3 py-2 text-xs">{date(inv.issuedAt, l)}</td>
              <td className="whitespace-nowrap px-3 py-2 text-xs font-semibold tabular-nums">{money(inv.total, l)}</td>
              <td className="whitespace-nowrap px-3 py-2 text-xs tabular-nums text-emerald-600">{money(inv.paidAmount, l)}</td>
              <td className="whitespace-nowrap px-3 py-2 text-xs tabular-nums">{money(Number(inv.total) - Number(inv.paidAmount), l)}</td>
              <td className="px-3 py-2"><StatusBadge status={inv.status} label={t(`status.${inv.status}` as MsgKey)} /></td>
              <td className="px-3 py-2 text-end"><Link href={`/${l}/invoices/${inv.id}`} className="text-xs font-medium text-primary hover:underline">{t("common.view")}</Link></td>
            </tr>
          ))}
        </SimpleTable>
      ) : (
        <EmptyState label={t("invoices.noInvoices")} />
      )}
    </div>
  );
}
