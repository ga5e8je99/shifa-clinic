import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { db } from "@/lib/db";
import { getT, type MsgKey } from "@/lib/dict";
import { dateTime, money } from "@/lib/format";
import { isLocale, pick } from "@/lib/locale";
import { can } from "@/lib/permissions";
import { requirePermission } from "@/lib/session";
import { PageHeader, SimpleTable, StatusBadge } from "@/components/app/ui";
import { SubmitButton } from "@/components/app/submit-button";
import { cancelPrescription, dispensePrescription } from "../actions";

export const dynamic = "force-dynamic";

export default async function PrescriptionDetailPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  const l = isLocale(locale) ? locale : "ar";
  const t = getT(l);
  const user = await requirePermission(l, "prescriptions.read");

  const prescription = await db.prescription.findUnique({
    where: { id },
    include: { patient: true, doctor: true, encounter: true, items: { include: { drug: true } } },
  });
  if (!prescription) notFound();

  const canDispense = can(user.role, "prescriptions.dispense") && prescription.status === "ACTIVE";
  const canWrite = can(user.role, "prescriptions.write") && prescription.status === "ACTIVE";
  const total = prescription.items.reduce((acc, it) => acc + Number(it.drug.unitPrice) * it.quantity, 0);

  return (
    <div className="space-y-4">
      <PageHeader
        title={`${t("prescriptions.code")} ${prescription.code}`}
        subtitle={`${pick(l, prescription.patient.nameAr, prescription.patient.name)} · ${dateTime(prescription.createdAt, l)}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={prescription.status} label={t(`status.${prescription.status}` as MsgKey)} />
            {canDispense ? (
              <form action={dispensePrescription}>
                <input type="hidden" name="locale" value={l} />
                <input type="hidden" name="id" value={prescription.id} />
                <SubmitButton><CheckCircle2 className="size-3.5" /> {t("prescriptions.dispense")}</SubmitButton>
              </form>
            ) : null}
            {canWrite ? (
              <form action={cancelPrescription}>
                <input type="hidden" name="locale" value={l} />
                <input type="hidden" name="id" value={prescription.id} />
                <SubmitButton variant="danger">{t("prescriptions.cancel")}</SubmitButton>
              </form>
            ) : null}
          </div>
        }
      />

      <div className="grid gap-3 sm:grid-cols-4">
        <div className="rounded-xl bg-card p-3 ring-1 ring-foreground/10">
          <p className="text-[10px] uppercase text-muted-foreground">{t("common.patient")}</p>
          <Link href={`/${l}/patients/${prescription.patientId}`} className="text-sm font-medium hover:text-primary">{pick(l, prescription.patient.nameAr, prescription.patient.name)}</Link>
        </div>
        <div className="rounded-xl bg-card p-3 ring-1 ring-foreground/10">
          <p className="text-[10px] uppercase text-muted-foreground">{t("common.doctor")}</p>
          <p className="text-sm font-medium">{pick(l, prescription.doctor.nameAr, prescription.doctor.name)}</p>
        </div>
        <div className="rounded-xl bg-card p-3 ring-1 ring-foreground/10">
          <p className="text-[10px] uppercase text-muted-foreground">{t("prescriptions.visit")}</p>
          {prescription.encounter ? (
            <Link href={`/${l}/encounters/${prescription.encounterId}`} className="text-sm font-medium text-primary hover:underline">{dateTime(prescription.encounter.visitDate, l)}</Link>
          ) : (
            <p className="text-sm">—</p>
          )}
        </div>
        <div className="rounded-xl bg-card p-3 ring-1 ring-foreground/10">
          <p className="text-[10px] uppercase text-muted-foreground">{t("common.total")}</p>
          <p className="text-sm font-semibold tabular-nums">{money(total, l)}</p>
        </div>
      </div>

      <SimpleTable head={[t("prescriptions.drug"), t("prescriptions.dosage"), t("prescriptions.frequency"), t("prescriptions.duration"), t("common.quantity"), t("common.price")]}>
        {prescription.items.map((it) => (
          <tr key={it.id}>
            <td className="px-3 py-2 text-xs font-medium">{pick(l, it.drug.nameAr, it.drug.name)} <span className="text-muted-foreground">{it.drug.strength}</span></td>
            <td className="px-3 py-2 text-xs">{it.dosage}</td>
            <td className="px-3 py-2 text-xs">{it.frequency}</td>
            <td className="px-3 py-2 text-xs tabular-nums">{it.durationDays}</td>
            <td className="px-3 py-2 text-xs tabular-nums">{it.quantity}</td>
            <td className="px-3 py-2 text-xs tabular-nums">{money(Number(it.drug.unitPrice) * it.quantity, l)}</td>
          </tr>
        ))}
      </SimpleTable>

      {prescription.notes ? (
        <div className="rounded-xl bg-card p-4 text-sm ring-1 ring-foreground/10">
          <p className="text-[10px] uppercase text-muted-foreground">{t("common.notes")}</p>
          <p className="mt-1">{prescription.notes}</p>
        </div>
      ) : null}
    </div>
  );
}
