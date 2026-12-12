import { db } from "@/lib/db";
import { getT, type MsgKey } from "@/lib/dict";
import { date } from "@/lib/format";
import { isLocale, type Locale } from "@/lib/locale";
import { requirePatient } from "@/lib/session";
import { EmptyState, PageHeader, StatusBadge } from "@/components/app/ui";

export const dynamic = "force-dynamic";

export default async function PortalPrescriptionsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const l: Locale = isLocale(locale) ? locale : "ar";
  const t = getT(l);
  const user = await requirePatient(l);

  const prescriptions = await db.prescription.findMany({
    where: { patientId: user.patientId },
    include: {
      doctor: true,
      items: { include: { drug: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="mx-auto max-w-6xl space-y-5 px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader title={t("portal.nav.prescriptions")} subtitle={t("prescriptions.subtitle")} />

      {prescriptions.length === 0 ? (
        <EmptyState label={t("common.empty")} />
      ) : (
        <div className="space-y-4">
          {prescriptions.map((rx) => (
            <section key={rx.id} className="rounded-xl bg-card p-5 ring-1 ring-foreground/10">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                <div>
                  <p className="font-mono text-sm font-bold" dir="ltr">{rx.code}</p>
                  <p className="text-xs text-muted-foreground">
                    {l === "ar" ? rx.doctor.nameAr : rx.doctor.name} · {date(rx.createdAt, l)}
                  </p>
                </div>
                <StatusBadge status={rx.status} label={t(`status.${rx.status}` as MsgKey)} />
              </div>

              {rx.items.length === 0 ? (
                <p className="mt-3 text-xs text-muted-foreground">{t("prescriptions.noItems")}</p>
              ) : (
                <ul className="mt-3 divide-y divide-border">
                  {rx.items.map((item) => (
                    <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-xs">
                      <div>
                        <p className="font-semibold text-foreground">
                          {l === "ar" ? item.drug.nameAr : item.drug.name}{" "}
                          <span className="font-normal text-muted-foreground">({item.drug.strength})</span>
                        </p>
                        {item.instructions ? (
                          <p className="mt-0.5 text-muted-foreground">{item.instructions}</p>
                        ) : null}
                      </div>
                      <div className="text-end text-muted-foreground">
                        <span>{item.dosage}</span> · <span>{item.frequency}</span> ·{" "}
                        <span>{item.durationDays} {t("prescriptions.duration")}</span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}

              {rx.notes ? (
                <p className="mt-3 rounded-lg bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
                  {rx.notes}
                </p>
              ) : null}
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
