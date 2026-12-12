import { db } from "@/lib/db";
import { getT, type MsgKey } from "@/lib/dict";
import { date, money } from "@/lib/format";
import { isLocale, type Locale } from "@/lib/locale";
import { requirePatient } from "@/lib/session";
import { EmptyState, PageHeader, SimpleTable, StatusBadge } from "@/components/app/ui";

export const dynamic = "force-dynamic";

export default async function PortalInvoicesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const l: Locale = isLocale(locale) ? locale : "ar";
  const t = getT(l);
  const user = await requirePatient(l);

  const invoices = await db.invoice.findMany({
    where: { patientId: user.patientId },
    include: { items: true },
    orderBy: { issuedAt: "desc" },
  });

  return (
    <div className="mx-auto max-w-6xl space-y-5 px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader title={t("portal.nav.invoices")} subtitle={t("invoices.subtitle")} />

      {invoices.length === 0 ? (
        <EmptyState label={t("invoices.noInvoices")} />
      ) : (
        <SimpleTable
          head={[
            t("invoices.number"),
            t("invoices.issued"),
            t("invoices.items"),
            t("invoices.total"),
            t("invoices.paid"),
            t("invoices.balance"),
            t("common.status"),
          ]}
        >
          {invoices.map((inv) => {
            const balance = Math.max(0, Number(inv.total) - Number(inv.paidAmount));
            return (
              <tr key={inv.id} className="hover:bg-muted/40">
                <td className="whitespace-nowrap px-3 py-2.5 font-mono text-xs" dir="ltr">
                  {inv.number}
                </td>
                <td className="whitespace-nowrap px-3 py-2.5 text-xs">{date(inv.issuedAt, l)}</td>
                <td className="px-3 py-2.5 text-xs text-muted-foreground">
                  {inv.items
                    .map((it) => (l === "ar" ? it.descriptionAr || it.description : it.description))
                    .join("، ") || "—"}
                </td>
                <td className="whitespace-nowrap px-3 py-2.5 text-xs font-semibold tabular-nums">
                  {money(inv.total, l)}
                </td>
                <td className="whitespace-nowrap px-3 py-2.5 text-xs tabular-nums">
                  {money(inv.paidAmount, l)}
                </td>
                <td className="whitespace-nowrap px-3 py-2.5 text-xs font-medium tabular-nums">
                  {money(balance, l)}
                </td>
                <td className="px-3 py-2.5">
                  <StatusBadge status={inv.status} label={t(`status.${inv.status}` as MsgKey)} />
                </td>
              </tr>
            );
          })}
        </SimpleTable>
      )}
    </div>
  );
}
