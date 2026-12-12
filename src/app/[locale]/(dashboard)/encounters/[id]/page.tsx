import Link from "next/link";
import { notFound } from "next/navigation";
import { FlaskConical, Pill, ReceiptText } from "lucide-react";
import { db } from "@/lib/db";
import { getT, type MsgKey } from "@/lib/dict";
import { dateTime, money } from "@/lib/format";
import { isLocale, pick } from "@/lib/locale";
import { can } from "@/lib/permissions";
import { requirePermission } from "@/lib/session";
import { EmptyState, PageHeader, StatusBadge } from "@/components/app/ui";
import { SubmitButton } from "@/components/app/submit-button";
import { EncounterForm } from "../encounter-form";
import { closeEncounter, reopenEncounter, updateEncounter } from "../actions";

export const dynamic = "force-dynamic";

const VITAL_LABELS: Record<string, MsgKey> = {
  bp: "encounters.bp", hr: "encounters.hr", temp: "encounters.temp",
  weight: "encounters.weight", height: "encounters.height",
  spo2: "encounters.spo2", glucose: "encounters.glucose",
};

export default async function EncounterDetailPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  const l = isLocale(locale) ? locale : "ar";
  const t = getT(l);
  const user = await requirePermission(l, "encounters.read");

  const encounter = await db.encounter.findUnique({
    where: { id },
    include: {
      patient: true,
      doctor: true,
      prescriptions: { include: { _count: { select: { items: true } } }, orderBy: { createdAt: "desc" } },
      labOrders: { include: { test: true }, orderBy: { orderedAt: "desc" } },
      invoices: { orderBy: { issuedAt: "desc" } },
    },
  });
  if (!encounter) notFound();

  const writable = can(user.role, "encounters.write");
  const vitals = (encounter.vitals ?? {}) as Record<string, string>;
  const name = pick(l, encounter.patient.nameAr, encounter.patient.name);

  return (
    <div className="space-y-4">
      <PageHeader
        title={`${name} · ${dateTime(encounter.visitDate, l)}`}
        subtitle={`${pick(l, encounter.doctor.nameAr, encounter.doctor.name)} · ${encounter.patient.mrn}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={encounter.status} label={t(`status.${encounter.status}` as MsgKey)} />
            {writable ? (
              <>
                <Link href={`/${l}/prescriptions/new?encounterId=${encounter.id}`} className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs font-medium hover:border-primary/40 hover:text-primary">
                  <Pill className="size-3.5" /> {t("encounters.addPrescription")}
                </Link>
                <Link href={`/${l}/labs/new?encounterId=${encounter.id}`} className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs font-medium hover:border-primary/40 hover:text-primary">
                  <FlaskConical className="size-3.5" /> {t("encounters.orderLab")}
                </Link>
                <Link href={`/${l}/invoices/new?encounterId=${encounter.id}&patientId=${encounter.patientId}`} className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs font-medium hover:border-primary/40 hover:text-primary">
                  <ReceiptText className="size-3.5" /> {t("encounters.createInvoice")}
                </Link>
                <form action={encounter.status === "OPEN" ? closeEncounter : reopenEncounter}>
                  <input type="hidden" name="locale" value={l} />
                  <input type="hidden" name="id" value={encounter.id} />
                  <SubmitButton variant="outline">{encounter.status === "OPEN" ? t("encounters.close") : t("encounters.open")}</SubmitButton>
                </form>
              </>
            ) : null}
          </div>
        }
      />

      {Object.keys(vitals).length ? (
        <div className="grid grid-cols-2 gap-2 rounded-xl bg-card p-4 ring-1 ring-foreground/10 sm:grid-cols-4 lg:grid-cols-7">
          {Object.entries(vitals).map(([key, value]) => (
            <div key={key}>
              <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">{t(VITAL_LABELS[key] ?? "encounters.vitals")}</p>
              <p className="text-sm font-semibold tabular-nums" dir="ltr">{value}</p>
            </div>
          ))}
        </div>
      ) : null}

      {writable ? (
        <EncounterForm t={t} locale={l} action={updateEncounter} values={{ ...encounter, vitals }} submitLabel={t("common.save")} />
      ) : (
        <div className="rounded-xl bg-card p-5 ring-1 ring-foreground/10">
          <p className="text-xs text-muted-foreground">{t("encounters.diagnosis")}</p>
          <p className="text-sm font-medium">{encounter.diagnosis}</p>
          <p className="mt-3 text-xs text-muted-foreground">{t("encounters.plan")}</p>
          <p className="text-sm">{encounter.plan ?? "—"}</p>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-3">
        <section>
          <h2 className="mb-2 text-sm font-semibold">{t("prescriptions.title")}</h2>
          {encounter.prescriptions.length ? (
            <ul className="divide-y divide-border rounded-xl bg-card ring-1 ring-foreground/10">
              {encounter.prescriptions.map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-2 px-3 py-2">
                  <Link href={`/${l}/prescriptions/${p.id}`} className="font-mono text-xs font-semibold text-primary" dir="ltr">{p.code}</Link>
                  <StatusBadge status={p.status} label={t(`status.${p.status}` as MsgKey)} />
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState label={t("prescriptions.noItems")} />
          )}
        </section>

        <section>
          <h2 className="mb-2 text-sm font-semibold">{t("labs.title")}</h2>
          {encounter.labOrders.length ? (
            <ul className="divide-y divide-border rounded-xl bg-card ring-1 ring-foreground/10">
              {encounter.labOrders.map((o) => (
                <li key={o.id} className="flex items-center justify-between gap-2 px-3 py-2">
                  <Link href={`/${l}/labs/${o.id}`} className="text-xs font-medium hover:text-primary">{pick(l, o.test.nameAr, o.test.name)}</Link>
                  <StatusBadge status={o.status} label={t(`status.${o.status}` as MsgKey)} />
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState label={t("labs.noOrders")} />
          )}
        </section>

        <section>
          <h2 className="mb-2 text-sm font-semibold">{t("invoices.title")}</h2>
          {encounter.invoices.length ? (
            <ul className="divide-y divide-border rounded-xl bg-card ring-1 ring-foreground/10">
              {encounter.invoices.map((inv) => (
                <li key={inv.id} className="flex items-center justify-between gap-2 px-3 py-2">
                  <Link href={`/${l}/invoices/${inv.id}`} className="font-mono text-xs font-semibold text-primary" dir="ltr">{inv.number}</Link>
                  <div className="text-end">
                    <p className="text-xs font-semibold tabular-nums">{money(inv.total, l)}</p>
                    <StatusBadge status={inv.status} label={t(`status.${inv.status}` as MsgKey)} />
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState label={t("invoices.noInvoices")} />
          )}
        </section>
      </div>
    </div>
  );
}
