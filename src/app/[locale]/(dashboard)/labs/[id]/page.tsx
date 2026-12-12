import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getT, type MsgKey } from "@/lib/dict";
import { dateTime, money } from "@/lib/format";
import { isLocale, pick } from "@/lib/locale";
import { can } from "@/lib/permissions";
import { requirePermission } from "@/lib/session";
import { Field, PageHeader, StatusBadge, inputClass, textareaClass } from "@/components/app/ui";
import { SubmitButton } from "@/components/app/submit-button";
import { saveLabResult, setLabStatus } from "../actions";

export const dynamic = "force-dynamic";

export default async function LabOrderPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  const l = isLocale(locale) ? locale : "ar";
  const t = getT(l);
  const user = await requirePermission(l, "labs.read");

  const order = await db.labOrder.findUnique({
    where: { id },
    include: { patient: true, doctor: true, test: true, encounter: true },
  });
  if (!order) notFound();

  const writable = can(user.role, "labs.write");
  const transitions: { status: string; label: string }[] = [
    { status: "COLLECTED", label: t("labs.collect") },
    { status: "IN_PROGRESS", label: t("labs.startProcessing") },
    { status: "CANCELLED", label: t("labs.cancel") },
  ].filter((tr) => {
    if (tr.status === "COLLECTED") return order.status === "ORDERED";
    if (tr.status === "IN_PROGRESS") return ["ORDERED", "COLLECTED"].includes(order.status);
    return ["ORDERED", "COLLECTED", "IN_PROGRESS"].includes(order.status);
  });

  return (
    <div className="space-y-4">
      <PageHeader
        title={`${t("labs.code")} ${order.code}`}
        subtitle={`${pick(l, order.test.nameAr, order.test.name)} · ${pick(l, order.patient.nameAr, order.patient.name)}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={order.status} label={t(`status.${order.status}` as MsgKey)} />
            {writable
              ? transitions.map((tr) => (
                  <form key={tr.status} action={setLabStatus}>
                    <input type="hidden" name="locale" value={l} />
                    <input type="hidden" name="id" value={order.id} />
                    <input type="hidden" name="status" value={tr.status} />
                    <SubmitButton variant="outline">{tr.label}</SubmitButton>
                  </form>
                ))
              : null}
          </div>
        }
      />

      <div className="grid gap-3 sm:grid-cols-4">
        <div className="rounded-xl bg-card p-3 ring-1 ring-foreground/10">
          <p className="text-[10px] uppercase text-muted-foreground">{t("common.patient")}</p>
          <Link href={`/${l}/patients/${order.patientId}`} className="text-sm font-medium hover:text-primary">{pick(l, order.patient.nameAr, order.patient.name)}</Link>
        </div>
        <div className="rounded-xl bg-card p-3 ring-1 ring-foreground/10">
          <p className="text-[10px] uppercase text-muted-foreground">{t("common.doctor")}</p>
          <p className="text-sm font-medium">{pick(l, order.doctor.nameAr, order.doctor.name)}</p>
        </div>
        <div className="rounded-xl bg-card p-3 ring-1 ring-foreground/10">
          <p className="text-[10px] uppercase text-muted-foreground">{t("labs.priority")}</p>
          <p className="text-sm font-medium">{t(`labs.priority.${order.priority}` as MsgKey)}</p>
        </div>
        <div className="rounded-xl bg-card p-3 ring-1 ring-foreground/10">
          <p className="text-[10px] uppercase text-muted-foreground">{t("common.price")}</p>
          <p className="text-sm font-semibold tabular-nums">{money(order.test.price, l)}</p>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl bg-card p-4 ring-1 ring-foreground/10">
          <p className="text-xs font-semibold">{t("labs.orderedAt")}</p>
          <p className="mt-1 text-sm">{dateTime(order.orderedAt, l)}</p>
          {order.collectedAt ? (
            <>
              <p className="mt-3 text-xs font-semibold">{t("labs.collect")}</p>
              <p className="mt-1 text-sm">{dateTime(order.collectedAt, l)}</p>
            </>
          ) : null}
          {order.encounter ? (
            <>
              <p className="mt-3 text-xs font-semibold">{t("prescriptions.visit")}</p>
              <Link href={`/${l}/encounters/${order.encounterId}`} className="text-sm text-primary hover:underline">{dateTime(order.encounter.visitDate, l)}</Link>
            </>
          ) : null}
        </div>

        <div className="rounded-xl bg-card p-4 ring-1 ring-foreground/10">
          <p className="mb-2 text-xs font-semibold">{t("labs.result")}</p>
          {order.resultValue ? (
            <div>
              <p className="rounded-lg bg-muted/60 p-3 font-mono text-sm" dir="ltr">{order.resultValue}</p>
              {order.resultNotes ? <p className="mt-2 text-sm text-muted-foreground">{order.resultNotes}</p> : null}
              <p className="mt-2 text-[11px] text-muted-foreground">{dateTime(order.resultAt, l)}</p>
            </div>
          ) : writable && ["COLLECTED", "IN_PROGRESS"].includes(order.status) ? (
            <form action={saveLabResult} className="space-y-3">
              <input type="hidden" name="locale" value={l} />
              <input type="hidden" name="id" value={order.id} />
              <Field label={t("labs.resultValue")}>
                <input name="resultValue" required className={inputClass} dir="ltr" placeholder="Hb 13.8 g/dL" />
              </Field>
              <Field label={t("labs.resultNotes")}>
                <textarea name="resultNotes" rows={2} className={textareaClass} />
              </Field>
              <SubmitButton>{t("labs.complete")}</SubmitButton>
            </form>
          ) : (
            <p className="text-sm text-muted-foreground">{t("common.none")}</p>
          )}
        </div>
      </div>
    </div>
  );
}
