import Link from "next/link";
import { redirect } from "next/navigation";
import { Activity } from "lucide-react";
import { signOut } from "@/lib/auth";
import { getT } from "@/lib/dict";
import { isLocale, otherLocale, type Locale } from "@/lib/locale";
import { requirePatient } from "@/lib/session";
import { PortalNavbar, type PortalNavLink } from "@/components/portal/portal-navbar";

export default async function PortalLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) redirect("/ar/portal");
  const l: Locale = locale;
  const user = await requirePatient(l);
  const t = getT(l);
  const displayName = l === "ar" ? user.nameAr || user.name : user.name;

  const links: PortalNavLink[] = [
    { href: `/${l}/portal`, label: t("portal.nav.overview"), icon: "home", exact: true },
    { href: `/${l}/portal/nearby`, label: t("portal.nav.nearby"), icon: "nearby" },
    { href: `/${l}/portal/appointments`, label: t("portal.nav.appointments"), icon: "appointments" },
    { href: `/${l}/portal/prescriptions`, label: t("portal.nav.prescriptions"), icon: "prescriptions" },
    { href: `/${l}/portal/labs`, label: t("portal.nav.labs"), icon: "labs" },
    { href: `/${l}/portal/invoices`, label: t("portal.nav.invoices"), icon: "invoices" },
  ];

  async function handleSignOut() {
    "use server";
    await signOut({ redirectTo: `/${l}/login` });
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <PortalNavbar
        locale={l}
        otherLocale={otherLocale(l)}
        appName={t("app.name")}
        portalLabel={t("portal.product")}
        userName={displayName}
        logoutLabel={t("auth.logout")}
        links={links}
        signOutAction={handleSignOut}
      />

      <main className="flex-1">{children}</main>

      <footer className="mt-16 border-t border-border/60 bg-card/60">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-8 text-sm text-muted-foreground sm:flex-row sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5">
            <span className="flex size-8 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Activity className="size-4" />
            </span>
            <span className="font-bold text-foreground">{t("app.name")}</span>
            <span>·</span>
            <span className="text-xs">{t("portal.product")}</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-4 text-xs">
            {links.map((item) => (
              <Link key={item.href} href={item.href} className="transition hover:text-primary">
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
}
