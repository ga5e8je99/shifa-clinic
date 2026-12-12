import Link from "next/link";
import { Plus } from "lucide-react";
import { db } from "@/lib/db";
import { getT } from "@/lib/dict";
import { date, money, num } from "@/lib/format";
import { isLocale, pick } from "@/lib/locale";
import { can } from "@/lib/permissions";
import { requirePermission } from "@/lib/session";
import { EmptyState, PageHeader, SimpleTable } from "@/components/app/ui";

export const dynamic = "force-dynamic";

export default async function PharmacyPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ low?: string }>;
}) {
  const { locale } = await params;
  const { low } = await searchParams;
  const l = isLocale(locale) ? locale : "ar";
  const t = getT(l);
  const user = await requirePermission(l, "pharmacy.read");

  const drugs = await db.drug.findMany({ where: { active: true }, orderBy: { name: "asc" } });
  const filtered = low === "1" ? drugs.filter((d) => d.stockQty < d.reorderLevel) : drugs;
  const lowCount = drugs.filter((d) => d.stockQty < d.reorderLevel).length;

  return (
    <div>
      <PageHeader
        title={t("pharmacy.title")}
        subtitle={`${num(drugs.length, l)} · ${t("pharmacy.lowStock")}: ${num(lowCount, l)}`}
        actions={
          can(user.role, "pharmacy.write") ? (
            <Link href={`/${l}/pharmacy/new`} className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90">
              <Plus className="size-3.5" /> {t("pharmacy.newDrug")}
            </Link>
          ) : null
        }
      />

      <div className="mb-4 flex gap-1.5">
        <Link href={`/${l}/pharmacy`} className={`rounded-lg border px-2.5 py-1 text-xs ${!low ? "border-primary/40 bg-primary/10 font-semibold text-primary" : "border-border text-muted-foreground hover:bg-muted"}`}>{t("common.all")}</Link>
        <Link href={`/${l}/pharmacy?low=1`} className={`rounded-lg border px-2.5 py-1 text-xs ${low ? "border-primary/40 bg-primary/10 font-semibold text-primary" : "border-border text-muted-foreground hover:bg-muted"}`}>{t("pharmacy.lowStockOnly")}</Link>
      </div>

      {filtered.length ? (
        <SimpleTable head={[t("pharmacy.sku"), t("pharmacy.drug"), t("pharmacy.form"), t("pharmacy.stock"), t("pharmacy.reorder"), t("common.price"), t("pharmacy.expiry"), ""]}>
          {filtered.map((d) => {
            const lowStock = d.stockQty < d.reorderLevel;
            return (
              <tr key={d.id} className="hover:bg-muted/40">
                <td className="whitespace-nowrap px-3 py-2 font-mono text-[11px] text-muted-foreground" dir="ltr">{d.sku}</td>
                <td className="px-3 py-2">
                  <Link href={`/${l}/pharmacy/${d.id}`} className="text-xs font-medium hover:text-primary">{pick(l, d.nameAr, d.name)}</Link>
                  <span className="block text-[11px] text-muted-foreground">{d.strength}</span>
                </td>
                <td className="px-3 py-2 text-xs text-muted-foreground">{d.form}</td>
                <td className="px-3 py-2">
                  <span className={`text-xs font-semibold tabular-nums ${d.stockQty === 0 ? "text-destructive" : lowStock ? "text-amber-600" : ""}`}>{num(d.stockQty, l)}</span>
                  {lowStock ? <span className="ms-1 inline-block size-1.5 rounded-full bg-amber-500 align-middle" /> : null}
                </td>
                <td className="px-3 py-2 text-xs tabular-nums text-muted-foreground">{d.reorderLevel}</td>
                <td className="whitespace-nowrap px-3 py-2 text-xs tabular-nums">{money(d.unitPrice, l)}</td>
                <td className="whitespace-nowrap px-3 py-2 text-xs text-muted-foreground">{d.expiryDate ? date(d.expiryDate, l) : "—"}</td>
                <td className="px-3 py-2 text-end"><Link href={`/${l}/pharmacy/${d.id}`} className="text-xs font-medium text-primary hover:underline">{t("common.view")}</Link></td>
              </tr>
            );
          })}
        </SimpleTable>
      ) : (
        <EmptyState label={t("common.empty")} />
      )}
    </div>
  );
}
