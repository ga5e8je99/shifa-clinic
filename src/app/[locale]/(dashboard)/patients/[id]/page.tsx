import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarPlus, FilePlus2, Pencil, ReceiptText } from "lucide-react";
import { db } from "@/lib/db";
import { getT, type MsgKey } from "@/lib/dict";
import { age, date, dateTime, money } from "@/lib/format";
import { isLocale, pick } from "@/lib/locale";
import { requirePermission } from "@/lib/session";
import { EmptyState, PageHeader, SimpleTable, StatusBadge } from "@/components/app/ui";

export const dynamic = "force-dynamic";

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 text-sm">{value}</dd>
    </div>
  );
}

export default async function PatientDetailPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  const l = isLocale(locale) ? locale : "ar";
  const t = getT(l);
  await requirePermission(l, "patients.read");

  const patient = await db.patient.findUnique({
    where: { id },
    include: {
      encounters: { include: { doctor: true }, orderBy: { visitDate: "desc" }, take: 8 },
      prescriptions: { include: { doctor: true, _count: { select: { items: true } } }, orderBy: { createdAt: "desc" }, take: 6 },
      labOrders: { include: { test: true, doctor: true }, orderBy: { orderedAt: "desc" }, take: 6 },
      invoices: { orderBy: { issuedAt: "desc" }, take: 6 },
      appointments: { include: { doctor: true }, orderBy: { scheduledAt: "desc" }, take: 6 },
    },
  });
  if (!patient) notFound();

  const name = pick(l, patient.nameAr, patient.name);
  const lastVisit = patient.encounters[0]?.visitDate;

  return (
    <div className="space-y-4">
      <PageHeader
        title={name}
        subtitle={`${patient.mrn} · ${age(patient.dateOfBirth)} · ${patient.gender === "MALE" ? t("patients.male") : t("patients.female")}`}
        actions={
          <div className="flex flex-wrap gap-2">
            <Link href={`/${l}/appointments/new?patientId=${patient.id}`} className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-medium hover:border-primary/40 hover:text-primary">
              <CalendarPlus className="size-3.5" /> {t("appointments.new")}
            </Link>
            <Link href={`/${l}/encounters/new?patientId=${patient.id}`} className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-medium hover:border-primary/40 hover:text-primary">
              <FilePlus2 className="size-3.5" /> {t("encounters.new")}
            </Link>
            <Link href={`/${l}/invoices/new?patientId=${patient.id}`} className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-medium hover:border-primary/40 hover:text-primary">
              <ReceiptText className="size-3.5" /> {t("invoices.new")}
            </Link>
            <Link href={`/${l}/patients/${patient.id}/edit`} className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90">
              <Pencil className="size-3.5" /> {t("common.edit")}
            </Link>
          </div>
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-xl bg-card p-4 ring-1 ring-foreground/10 lg:col-span-2">
          <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            <Info label={t("common.phone")} value={patient.phone} />
            <Info label={t("common.email")} value={patient.email ?? "—"} />
            <Info label={t("patients.nationalId")} value={patient.nationalId ?? "—"} />
            <Info label={t("patients.bloodType")} value={patient.bloodType?.replace("_POS", "+").replace("_NEG", "-") ?? "—"} />
            <Info label={t("patients.city")} value={patient.city ?? "—"} />
            <Info label={t("patients.address")} value={patient.address ?? "—"} />
            <Info label={t("patients.insurance")} value={patient.insuranceProvider ?? "—"} />
            <Info label={t("patients.insuranceNumber")} value={patient.insuranceNumber ?? "—"} />
            <Info label={t("patients.lastVisit")} value={lastVisit ? date(lastVisit, l) : "—"} />
          </dl>
        </div>
        <div className="space-y-3">
          <div className="rounded-xl bg-card p-4 ring-1 ring-foreground/10">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{t("patients.allergies")}</p>
            <p className="mt-1 text-sm text-destructive">{patient.allergies ?? t("common.none")}</p>
          </div>
          <div className="rounded-xl bg-card p-4 ring-1 ring-foreground/10">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{t("patients.chronic")}</p>
            <p className="mt-1 text-sm">{patient.chronicConditions ?? t("common.none")}</p>
          </div>
          <div className="rounded-xl bg-card p-4 ring-1 ring-foreground/10">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{t("patients.emergency")}</p>
            <p className="mt-1 text-sm">{patient.emergencyName ?? "—"}</p>
            <p className="text-xs text-muted-foreground" dir="ltr">{patient.emergencyPhone ?? ""}</p>
          </div>
        </div>
      </div>

      <section>
        <h2 className="mb-2 text-sm font-semibold">{t("patients.visits")}</h2>
        {patient.encounters.length ? (
          <SimpleTable head={[t("encounters.visitDate"), t("common.doctor"), t("encounters.diagnosis"), t("common.status"), ""]}>
            {patient.encounters.map((e) => (
              <tr key={e.id} className="hover:bg-muted/40">
                <td className="whitespace-nowrap px-3 py-2 text-xs">{dateTime(e.visitDate, l)}</td>
                <td className="px-3 py-2 text-xs">{pick(l, e.doctor.nameAr, e.doctor.name)}</td>
                <td className="px-3 py-2 text-xs">{e.diagnosis}</td>
                <td className="px-3 py-2"><StatusBadge status={e.status} label={t(`status.${e.status}` as MsgKey)} /></td>
                <td className="px-3 py-2 text-end"><Link href={`/${l}/encounters/${e.id}`} className="text-xs font-medium text-primary hover:underline">{t("common.view")}</Link></td>
              </tr>
            ))}
          </SimpleTable>
        ) : (
          <EmptyState label={t("patients.noVisits")} />
        )}
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <section>
          <h2 className="mb-2 text-sm font-semibold">{t("patients.prescriptions")}</h2>
          {patient.prescriptions.length ? (
            <ul className="divide-y divide-border rounded-xl bg-card ring-1 ring-foreground/10">
              {patient.prescriptions.map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-2 px-3 py-2">
                  <div>
                    <Link href={`/${l}/prescriptions/${p.id}`} className="font-mono text-xs font-semibold text-primary" dir="ltr">{p.code}</Link>
                    <p className="text-[11px] text-muted-foreground">{pick(l, p.doctor.nameAr, p.doctor.name)} · {p._count.items} {t("prescriptions.items")}</p>
                  </div>
                  <StatusBadge status={p.status} label={t(`status.${p.status}` as MsgKey)} />
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState label={t("prescriptions.noItems")} />
          )}
        </section>

        <section>
          <h2 className="mb-2 text-sm font-semibold">{t("patients.labs")}</h2>
          {patient.labOrders.length ? (
            <ul className="divide-y divide-border rounded-xl bg-card ring-1 ring-foreground/10">
              {patient.labOrders.map((o) => (
                <li key={o.id} className="flex items-center justify-between gap-2 px-3 py-2">
                  <div>
                    <Link href={`/${l}/labs/${o.id}`} className="font-mono text-xs font-semibold text-primary" dir="ltr">{o.code}</Link>
                    <p className="text-[11px] text-muted-foreground">{pick(l, o.test.nameAr, o.test.name)}</p>
                  </div>
                  <StatusBadge status={o.status} label={t(`status.${o.status}` as MsgKey)} />
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState label={t("labs.noOrders")} />
          )}
        </section>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section>
          <h2 className="mb-2 text-sm font-semibold">{t("patients.invoices")}</h2>
          {patient.invoices.length ? (
            <ul className="divide-y divide-border rounded-xl bg-card ring-1 ring-foreground/10">
              {patient.invoices.map((inv) => (
                <li key={inv.id} className="flex items-center justify-between gap-2 px-3 py-2">
                  <div>
                    <Link href={`/${l}/invoices/${inv.id}`} className="font-mono text-xs font-semibold text-primary" dir="ltr">{inv.number}</Link>
                    <p className="text-[11px] text-muted-foreground">{date(inv.issuedAt, l)}</p>
                  </div>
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

        <section>
          <h2 className="mb-2 text-sm font-semibold">{t("patients.appointments")}</h2>
          {patient.appointments.length ? (
            <ul className="divide-y divide-border rounded-xl bg-card ring-1 ring-foreground/10">
              {patient.appointments.map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-2 px-3 py-2">
                  <div>
                    <p className="text-xs font-medium">{dateTime(a.scheduledAt, l)}</p>
                    <p className="text-[11px] text-muted-foreground">{pick(l, a.doctor.nameAr, a.doctor.name)}</p>
                  </div>
                  <StatusBadge status={a.status} label={t(`status.${a.status}` as MsgKey)} />
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState label={t("appointments.noAppointments")} />
          )}
        </section>
      </div>
    </div>
  );
}
