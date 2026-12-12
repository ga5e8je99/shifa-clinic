import { redirect } from "next/navigation";
import { getT, type MsgKey } from "@/lib/dict";
import { isLocale, type Locale } from "@/lib/locale";
import { can } from "@/lib/permissions";
import { requireUser } from "@/lib/session";
import { MobileNav, Sidebar, type NavItem } from "@/components/shell/sidebar";
import { Topbar } from "@/components/shell/topbar";

const NAV: { key: MsgKey; segment: string; icon: string; permission: Parameters<typeof can>[1] }[] = [
  { key: "nav.dashboard", segment: "dashboard", icon: "dashboard", permission: "patients.read" },
  { key: "nav.patients", segment: "patients", icon: "patients", permission: "patients.read" },
  { key: "nav.appointments", segment: "appointments", icon: "appointments", permission: "appointments.read" },
  { key: "nav.encounters", segment: "encounters", icon: "encounters", permission: "encounters.read" },
  { key: "nav.prescriptions", segment: "prescriptions", icon: "prescriptions", permission: "prescriptions.read" },
  { key: "nav.labs", segment: "labs", icon: "labs", permission: "labs.read" },
  { key: "nav.invoices", segment: "invoices", icon: "invoices", permission: "invoices.read" },
  { key: "nav.pharmacy", segment: "pharmacy", icon: "pharmacy", permission: "pharmacy.read" },
  { key: "nav.doctors", segment: "doctors", icon: "doctors", permission: "doctors.read" },
  { key: "nav.reports", segment: "reports", icon: "reports", permission: "reports.read" },
  { key: "nav.settings", segment: "settings", icon: "settings", permission: "settings.read" },
];

export default async function DashboardLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) redirect("/ar/dashboard");
  const l: Locale = locale;
  const user = await requireUser(l);
  if (user.role === "PATIENT") redirect(`/${l}/portal`);
  const t = getT(l);

  const items: NavItem[] = NAV.filter((n) => can(user.role, n.permission)).map((n) => ({
    key: n.key,
    href: `/${l}/${n.segment}`,
    icon: n.icon,
  }));
  const labels: Record<string, string> = {};
  for (const n of NAV) labels[n.key] = t(n.key);

  return (
    <div className="flex min-h-screen">
      <Sidebar items={items} locale={l} labels={labels} appName={t("app.name")} appProduct={t("app.product")} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar locale={l} user={user} roleLabel={t(`roles.${user.role}` as MsgKey)} />
        <MobileNav items={items} labels={labels} />
        <main className="flex-1 bg-background p-4 lg:p-6">{children}</main>
      </div>
    </div>
  );
}
