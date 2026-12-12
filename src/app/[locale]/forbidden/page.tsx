import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { getT } from "@/lib/dict";
import { isLocale } from "@/lib/locale";
import { getSessionUser } from "@/lib/session";

export default async function ForbiddenPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const l = isLocale(locale) ? locale : "ar";
  const t = getT(l);
  const user = await getSessionUser();
  const homeHref = user?.role === "PATIENT" ? `/${l}/portal` : `/${l}/dashboard`;
  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <div className="max-w-md text-center">
        <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-full bg-destructive/10 text-destructive">
          <ShieldAlert className="size-7" />
        </div>
        <h1 className="text-xl font-semibold">{t("forbidden.title")}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{t("forbidden.body")}</p>
        <Link href={homeHref} className="mt-6 inline-flex rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">
          {t("forbidden.back")}
        </Link>
      </div>
    </div>
  );
}
