import Link from "next/link";
import { Plus, Search } from "lucide-react";
import { db } from "@/lib/db";
import { getT, type MsgKey } from "@/lib/dict";
import { age, date, num } from "@/lib/format";
import { isLocale, pick } from "@/lib/locale";
import { requirePermission } from "@/lib/session";
import { EmptyState, PageHeader, Pagination, SimpleTable, inputClass } from "@/components/app/ui";

export const dynamic = "force-dynamic";
const PAGE_SIZE = 12;

export default async function PatientsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  const { locale } = await params;
  const { q, page: pageParam } = await searchParams;
  const l = isLocale(locale) ? locale : "ar";
  const t = getT(l);
  await requirePermission(l, "patients.read");

  const page = Math.max(1, Number(pageParam ?? 1) || 1);
  const where = q
    ? {
        OR: [
          { name: { contains: q, mode: "insensitive" as const } },
          { nameAr: { contains: q } },
          { mrn: { contains: q, mode: "insensitive" as const } },
          { phone: { contains: q } },
        ],
      }
    : {};

  const [total, patients] = await Promise.all([
    db.patient.count({ where }),
    db.patient.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: { _count: { select: { encounters: true } }, encounters: { orderBy: { visitDate: "desc" }, take: 1 } },
    }),
  ]);

  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const makeHref = (p: number) => `/${l}/patients?${new URLSearchParams({ ...(q ? { q } : {}), page: String(p) })}`;

  return (
    <div>
      <PageHeader
        title={t("patients.title")}
        subtitle={`${num(total, l)} ${t("patients.totalPatients")}`}
        actions={
          <Link href={`/${l}/patients/new`} className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90">
            <Plus className="size-3.5" /> {t("patients.new")}
          </Link>
        }
      />

      <form className="mb-4 flex max-w-md items-center gap-2" action={`/${l}/patients`}>
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute inset-y-0 start-2.5 my-auto size-4 text-muted-foreground" />
          <input name="q" defaultValue={q ?? ""} placeholder={t("patients.searchPlaceholder")} className={`${inputClass} ps-8`} />
        </div>
        <button type="submit" className="h-9 rounded-lg border border-border px-3 text-sm hover:bg-muted">{t("common.search")}</button>
      </form>

      {patients.length ? (
        <>
          <SimpleTable head={[t("patients.mrn"), t("common.name"), t("patients.age"), t("common.phone"), t("patients.insurance"), t("patients.lastVisit"), ""]}>
            {patients.map((p) => (
              <tr key={p.id} className="hover:bg-muted/40">
                <td className="whitespace-nowrap px-3 py-2 font-mono text-xs text-muted-foreground" dir="ltr">{p.mrn}</td>
                <td className="px-3 py-2">
                  <Link href={`/${l}/patients/${p.id}`} className="font-medium hover:text-primary">{pick(l, p.nameAr, p.name)}</Link>
                  <span className="block text-[11px] text-muted-foreground">
                    {p.gender === "MALE" ? t("patients.male") : t("patients.female")} · {p._count.encounters} {t("reports.visits")}
                  </span>
                </td>
                <td className="whitespace-nowrap px-3 py-2 text-xs tabular-nums">{age(p.dateOfBirth)}</td>
                <td className="whitespace-nowrap px-3 py-2 text-xs" dir="ltr">{p.phone}</td>
                <td className="px-3 py-2 text-xs text-muted-foreground">{p.insuranceProvider ?? t("common.none")}</td>
                <td className="whitespace-nowrap px-3 py-2 text-xs">{p.encounters[0] ? date(p.encounters[0].visitDate, l) : "—"}</td>
                <td className="px-3 py-2 text-end">
                  <Link href={`/${l}/patients/${p.id}`} className="text-xs font-medium text-primary hover:underline">{t("common.view")}</Link>
                </td>
              </tr>
            ))}
          </SimpleTable>
          <Pagination page={page} pages={pages} total={total} makeHref={makeHref} labels={{ of: t("common.of"), next: "›", prev: "‹" }} />
        </>
      ) : (
        <EmptyState label={t("common.empty")} />
      )}
    </div>
  );
}
