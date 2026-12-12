import { db } from "@/lib/db";
import { getT, type MsgKey } from "@/lib/dict";
import { date } from "@/lib/format";
import { isLocale, type Locale } from "@/lib/locale";
import { requirePatient } from "@/lib/session";
import { EmptyState, PageHeader, SimpleTable, StatusBadge } from "@/components/app/ui";

export const dynamic = "force-dynamic";

export default async function PortalLabsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const l: Locale = isLocale(locale) ? locale : "ar";
  const t = getT(l);
  const user = await requirePatient(l);

  const orders = await db.labOrder.findMany({
    where: { patientId: user.patientId },
    include: { test: true, doctor: true },
    orderBy: { orderedAt: "desc" },
  });

  return (
    <div className="mx-auto max-w-6xl space-y-5 px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader title={t("portal.nav.labs")} subtitle={t("labs.subtitle")} />

      {orders.length === 0 ? (
        <EmptyState label={t("labs.noOrders")} />
      ) : (
        <SimpleTable
          head={[
            t("labs.code"),
            t("labs.test"),
            t("common.doctor"),
            t("labs.orderedAt"),
            t("common.status"),
            t("labs.result"),
          ]}
        >
          {orders.map((order) => (
            <tr key={order.id} className="hover:bg-muted/40">
              <td className="whitespace-nowrap px-3 py-2.5 font-mono text-xs" dir="ltr">
                {order.code}
              </td>
              <td className="px-3 py-2.5 text-xs font-medium">
                {l === "ar" ? order.test.nameAr : order.test.name}
              </td>
              <td className="px-3 py-2.5 text-xs text-muted-foreground">
                {l === "ar" ? order.doctor.nameAr : order.doctor.name}
              </td>
              <td className="whitespace-nowrap px-3 py-2.5 text-xs">{date(order.orderedAt, l)}</td>
              <td className="px-3 py-2.5">
                <StatusBadge status={order.status} label={t(`status.${order.status}` as MsgKey)} />
              </td>
              <td className="px-3 py-2.5 text-xs">
                {order.resultValue ? (
                  <div>
                    <p className="font-semibold">{order.resultValue}</p>
                    {order.resultNotes ? (
                      <p className="text-[11px] text-muted-foreground">{order.resultNotes}</p>
                    ) : null}
                  </div>
                ) : (
                  <span className="text-muted-foreground">—</span>
                )}
              </td>
            </tr>
          ))}
        </SimpleTable>
      )}
    </div>
  );
}
