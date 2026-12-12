import Link from "next/link";
import { FilePlus2, Search } from "lucide-react";
import { db } from "@/lib/db";
import { getT, type MsgKey } from "@/lib/dict";
import { dateTime, num } from "@/lib/format";
import { isLocale, pick } from "@/lib/locale";
import { can } from "@/lib/permissions";
import { requirePermission } from "@/lib/session";
import { EmptyState, PageHeader, Pagination, SimpleTable, StatusBadge, inputClass } from "@/components/app/ui";

export const dynamic = "force-dynamic";
const PAGE_SIZE = 15;

export default async function EncountersPage({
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
  const user = await requirePermission(l, "encounters.read");

  const page = Math.max(1, Number(pageParam ?? 1) || 1);
  const where = q
    ? {
        OR: [
          { patient: { name: { contains: q, mode: "insensitive" as const } } },
          { patient: { nameAr: { contains: q } } },
          { patient: { mrn: { contains: q, mode: "insensitive" as const } } },
          { diagnosis: { contains: q, mode: "insensitive" as const } },
        ],
      }
    : {};

  const [total, encounters] = await Promise.all([
    db.encounter.count({ where }),
    db.encounter.findMany({
      where,
      include: { patient: true, doctor: true },
      orderBy: { visitDate: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
  ]);

  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const makeHref = (p: number) => `/${l}/encounters?${new URLSearchParams({ ...(q ? { q } : {}), page: String(p) })}`;

  return (
    <div>
      <PageHeader
        title={t("encounters.title")}
        subtitle={`${num(total, l)} ${t("reports.visits")}`}
        actions={
          can(user.role, "encounters.write") ? (
            <Link href={`/${l}/encounters/new`} className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90">
              <FilePlus2 className="size-3.5" /> {t("encounters.new")}
            </Link>
          ) : null
        }
      />

      <form className="mb-4 flex max-w-md items-center gap-2" action={`/${l}/encounters`}>
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute inset-y-0 start-2.5 my-auto size-4 text-muted-foreground" />
          <input name="q" defaultValue={q ?? ""} placeholder={t("patients.searchPlaceholder")} className={`${inputClass} ps-8`} />
        </div>
        <button type="submit" className="h-9 rounded-lg border border-border px-3 text-sm hover:bg-muted">{t("common.search")}</button>
      </form>

      {encounters.length ? (
        <>
          <SimpleTable head={[t("encounters.visitDate"), t("common.patient"), t("common.doctor"), t("encounters.diagnosis"), t("common.status"), ""]}>
            {encounters.map((e) => (
              <tr key={e.id} className="hover:bg-muted/40">
                <td className="whitespace-nowrap px-3 py-2 text-xs">{dateTime(e.visitDate, l)}</td>
                <td className="px-3 py-2">
                  <Link href={`/${l}/patients/${e.patientId}`} className="text-xs font-medium hover:text-primary">{pick(l, e.patient.nameAr, e.patient.name)}</Link>
                  <span className="block font-mono text-[10px] text-muted-foreground" dir="ltr">{e.patient.mrn}</span>
                </td>
                <td className="px-3 py-2 text-xs">{pick(l, e.doctor.nameAr, e.doctor.name)}</td>
                <td className="px-3 py-2 text-xs">{e.diagnosis}</td>
                <td className="px-3 py-2"><StatusBadge status={e.status} label={t(`status.${e.status}` as MsgKey)} /></td>
                <td className="px-3 py-2 text-end">
                  <Link href={`/${l}/encounters/${e.id}`} className="text-xs font-medium text-primary hover:underline">{t("common.view")}</Link>
                </td>
              </tr>
            ))}
          </SimpleTable>
          <Pagination page={page} pages={pages} total={total} makeHref={makeHref} labels={{ of: t("common.of"), next: "›", prev: "‹" }} />
        </>
      ) : (
        <EmptyState label={t("encounters.noEncounters")} />
      )}
    </div>
  );
}
