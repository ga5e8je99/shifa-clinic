import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getT, type MsgKey } from "@/lib/dict";
import { date, dateTime, money, num } from "@/lib/format";
import { isLocale, pick } from "@/lib/locale";
import { can } from "@/lib/permissions";
import { requirePermission } from "@/lib/session";
import { Field, PageHeader, StatusBadge, inputClass } from "@/components/app/ui";
import { SubmitButton } from "@/components/app/submit-button";
import { adjustStock } from "../actions";

export const dynamic = "force-dynamic";

export default async function DrugPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  const l = isLocale(locale) ? locale : "ar";
  const t = getT(l);
  const user = await requirePermission(l, "pharmacy.read");

  const drug = await db.drug.findUnique({
    where: { id },
    include: { movements: { orderBy: { createdAt: "desc" }, take: 25 } },
  });
  if (!drug) notFound();
  const writable = can(user.role, "pharmacy.write");
  const lowStock = drug.stockQty < drug.reorderLevel;

  return (
    <div className="space-y-4">
      <PageHeader
        title={pick(l, drug.nameAr, drug.name)}
        subtitle={`${drug.strength} · ${drug.form} · ${drug.sku}`}
        actions={
          <div className="flex items-center gap-2">
            {lowStock ? <StatusBadge status="PARTIAL" label={t("pharmacy.lowStock")} /> : <StatusBadge status="COMPLETED" label={t("pharmacy.allStocked")} />}
            <span className="rounded-lg bg-card px-3 py-1.5 text-sm font-bold tabular-nums ring-1 ring-foreground/10">{num(drug.stockQty, l)}</span>
          </div>
        }
      />

      <div className="grid gap-3 sm:grid-cols-4">
        <div className="rounded-xl bg-card p-3 ring-1 ring-foreground/10">
          <p className="text-[10px] uppercase text-muted-foreground">{t("common.price")}</p>
          <p className="text-sm font-semibold tabular-nums">{money(drug.unitPrice, l)}</p>
        </div>
        <div className="rounded-xl bg-card p-3 ring-1 ring-foreground/10">
          <p className="text-[10px] uppercase text-muted-foreground">{t("pharmacy.cost")}</p>
          <p className="text-sm font-semibold tabular-nums">{money(drug.costPrice, l)}</p>
        </div>
        <div className="rounded-xl bg-card p-3 ring-1 ring-foreground/10">
          <p className="text-[10px] uppercase text-muted-foreground">{t("pharmacy.reorder")}</p>
          <p className="text-sm font-semibold tabular-nums">{num(drug.reorderLevel, l)}</p>
        </div>
        <div className="rounded-xl bg-card p-3 ring-1 ring-foreground/10">
          <p className="text-[10px] uppercase text-muted-foreground">{t("pharmacy.expiry")}</p>
          <p className="text-sm font-semibold">{drug.expiryDate ? date(drug.expiryDate, l) : "—"}</p>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {writable ? (
          <form action={adjustStock} className="space-y-3 rounded-xl bg-card p-4 ring-1 ring-foreground/10">
            <p className="text-sm font-semibold">{t("pharmacy.stockIn")} / {t("pharmacy.adjust")}</p>
            <input type="hidden" name="locale" value={l} />
            <input type="hidden" name="drugId" value={drug.id} />
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label={t("pharmacy.movementType")}>
                <select name="type" className={inputClass}>
                  <option value="IN">{t("status.IN")}</option>
                  <option value="OUT">{t("status.OUT")}</option>
                  <option value="ADJUST">{t("status.ADJUST")}</option>
                </select>
              </Field>
              <Field label={t("common.quantity")}>
                <input type="number" name="quantity" min={1} defaultValue={10} className={inputClass} dir="ltr" />
              </Field>
              <Field label={t("pharmacy.reason")} className="sm:col-span-2">
                <input name="reason" className={inputClass} placeholder="Purchase order / damaged / count" />
              </Field>
            </div>
            <SubmitButton>{t("common.save")}</SubmitButton>
          </form>
        ) : null}

        <div className="rounded-xl bg-card p-4 ring-1 ring-foreground/10">
          <p className="mb-3 text-sm font-semibold">{t("pharmacy.movements")}</p>
          <ul className="divide-y divide-border">
            {drug.movements.map((m) => (
              <li key={m.id} className="flex items-center justify-between py-1.5">
                <div>
                  <p className="text-xs font-medium">
                    {m.type === "IN" ? "+" : m.type === "OUT" ? "−" : "="} {Math.abs(m.quantity)}
                    <span className="ms-2 text-[11px] text-muted-foreground">{m.reason ?? t(`status.${m.type}` as MsgKey)}</span>
                  </p>
                  <p className="text-[10px] text-muted-foreground">{dateTime(m.createdAt, l)}</p>
                </div>
                <StatusBadge status={m.type === "IN" ? "COMPLETED" : m.type === "OUT" ? "CANCELLED" : "OPEN"} label={t(`status.${m.type}` as MsgKey)} />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
