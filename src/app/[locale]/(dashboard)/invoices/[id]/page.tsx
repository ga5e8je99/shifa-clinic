import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getT, type MsgKey } from "@/lib/dict";
import { date, dateTime, money } from "@/lib/format";
import { isLocale, pick } from "@/lib/locale";
import { can } from "@/lib/permissions";
import { requirePermission } from "@/lib/session";
import { Field, PageHeader, StatusBadge, inputClass } from "@/components/app/ui";
import { SubmitButton } from "@/components/app/submit-button";
import { PrintButton } from "@/components/app/print-button";
import { addPayment, cancelInvoice } from "../actions";

export const dynamic = "force-dynamic";

export default async function InvoicePage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  const l = isLocale(locale) ? locale : "ar";
  const t = getT(l);
  const user = await requirePermission(l, "invoices.read");

  const invoice = await db.invoice.findUnique({
    where: { id },
    include: { patient: true, items: true, payments: { orderBy: { paidAt: "desc" } }, encounter: true },
  });
  if (!invoice) notFound();
  const clinic = await db.clinic.findFirst();
  const writable = can(user.role, "invoices.write");
  const balance = Number(invoice.total) - Number(invoice.paidAmount);

  return (
    <div className="space-y-4">
      <PageHeader
        title={`${t("invoices.number")} ${invoice.number}`}
        subtitle={`${pick(l, invoice.patient.nameAr, invoice.patient.name)} · ${date(invoice.issuedAt, l)}`}
        actions={
          <div className="flex items-center gap-2">
            <StatusBadge status={invoice.status} label={t(`status.${invoice.status}` as MsgKey)} />
            <PrintButton label={t("invoices.print")} />
            {writable && invoice.status !== "CANCELLED" ? (
              <form action={cancelInvoice}>
                <input type="hidden" name="locale" value={l} />
                <input type="hidden" name="invoiceId" value={invoice.id} />
                <SubmitButton variant="danger" confirm={`${t("invoices.cancelInvoice")}?`}>{t("invoices.cancelInvoice")}</SubmitButton>
              </form>
            ) : null}
          </div>
        }
      />

      <div className="rounded-xl bg-card p-5 ring-1 ring-foreground/10">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-4">
          <div>
            <p className="text-base font-bold">{pick(l, clinic?.nameAr, clinic?.name) ?? "—"}</p>
            <p className="text-xs text-muted-foreground">{pick(l, clinic?.addressAr, clinic?.address)}</p>
            <p className="text-xs text-muted-foreground" dir="ltr">{clinic?.phone}</p>
            <p className="mt-1 text-[11px] text-muted-foreground">{t("settings.vat")}: <span dir="ltr">{clinic?.vatNumber}</span></p>
          </div>
          <div className="text-end">
            <p className="text-[11px] uppercase text-muted-foreground">{t("invoices.billTo")}</p>
            <Link href={`/${l}/patients/${invoice.patientId}`} className="text-sm font-semibold hover:text-primary">{pick(l, invoice.patient.nameAr, invoice.patient.name)}</Link>
            <p className="font-mono text-[11px] text-muted-foreground" dir="ltr">{invoice.patient.mrn}</p>
            <p className="text-[11px] text-muted-foreground" dir="ltr">{invoice.patient.phone}</p>
          </div>
        </div>

        <table className="mt-4 w-full text-sm">
          <thead>
            <tr className="border-b border-border text-[11px] uppercase text-muted-foreground">
              <th className="py-2 text-start">{t("invoices.description")}</th>
              <th className="py-2 text-end">{t("common.quantity")}</th>
              <th className="py-2 text-end">{t("common.price")}</th>
              <th className="py-2 text-end">{t("invoices.lineTotal")}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {invoice.items.map((it) => (
              <tr key={it.id}>
                <td className="py-2">{pick(l, it.descriptionAr, it.description)}</td>
                <td className="py-2 text-end tabular-nums">{it.quantity}</td>
                <td className="py-2 text-end tabular-nums">{money(it.unitPrice, l)}</td>
                <td className="py-2 text-end tabular-nums">{money(it.total, l)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mt-4 ms-auto max-w-xs space-y-1.5 text-sm">
          <div className="flex justify-between"><span className="text-muted-foreground">{t("invoices.subtotal")}</span><span className="tabular-nums">{money(invoice.subtotal, l)}</span></div>
          <div className="flex justify-between"><span className="text-muted-foreground">{t("invoices.discount")}</span><span className="tabular-nums">-{money(invoice.discount, l)}</span></div>
          <div className="flex justify-between"><span className="text-muted-foreground">{t("invoices.tax")} ({Number(invoice.taxRate)}%)</span><span className="tabular-nums">{money(invoice.taxAmount, l)}</span></div>
          <div className="flex justify-between border-t border-border pt-1.5 font-bold"><span>{t("common.total")}</span><span className="tabular-nums">{money(invoice.total, l)}</span></div>
          <div className="flex justify-between text-emerald-600"><span>{t("invoices.paid")}</span><span className="tabular-nums">{money(invoice.paidAmount, l)}</span></div>
          <div className="flex justify-between font-semibold"><span>{t("invoices.balance")}</span><span className="tabular-nums">{money(balance, l)}</span></div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl bg-card p-4 ring-1 ring-foreground/10">
          <p className="mb-3 text-sm font-semibold">{t("invoices.payments")}</p>
          {invoice.payments.length ? (
            <ul className="divide-y divide-border text-sm">
              {invoice.payments.map((p) => (
                <li key={p.id} className="flex items-center justify-between py-2">
                  <div>
                    <p className="text-xs font-medium">{money(p.amount, l)}</p>
                    <p className="text-[11px] text-muted-foreground">{t(`invoices.method.${p.method}` as MsgKey)} · {dateTime(p.paidAt, l)}</p>
                  </div>
                  <span className="text-[11px] text-muted-foreground" dir="ltr">{p.reference ?? ""}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-muted-foreground">{t("common.none")}</p>
          )}
        </div>

        {writable && invoice.status !== "CANCELLED" && balance > 0 ? (
          <form action={addPayment} className="space-y-3 rounded-xl bg-card p-4 ring-1 ring-foreground/10">
            <p className="text-sm font-semibold">{t("invoices.addPayment")}</p>
            <input type="hidden" name="locale" value={l} />
            <input type="hidden" name="invoiceId" value={invoice.id} />
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label={t("common.amount")}>
                <input type="number" name="amount" min={0.01} step="0.01" defaultValue={balance.toFixed(2)} className={inputClass} dir="ltr" />
              </Field>
              <Field label={t("invoices.paymentMethod")}>
                <select name="method" className={inputClass}>
                  {["CASH", "CARD", "INSURANCE", "TRANSFER"].map((m) => (
                    <option key={m} value={m}>{t(`invoices.method.${m}` as MsgKey)}</option>
                  ))}
                </select>
              </Field>
              <Field label={t("common.notes")} className="sm:col-span-2">
                <input name="reference" className={inputClass} dir="ltr" />
              </Field>
            </div>
            <SubmitButton>{t("common.save")}</SubmitButton>
          </form>
        ) : null}
      </div>
    </div>
  );
}
