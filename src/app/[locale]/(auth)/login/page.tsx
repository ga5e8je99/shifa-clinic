import { redirect } from "next/navigation";
import { Activity, CalendarClock, FlaskConical, Pill, ReceiptText, Stethoscope } from "lucide-react";
import { getT } from "@/lib/dict";
import { isLocale, type Locale } from "@/lib/locale";
import { LoginForm } from "./login-form";

const DEMO_ACCOUNTS = [
  { email: "admin@shifa.demo", nameAr: "سارة العتيبي", nameEn: "Sara Al-Otaibi", roleKey: "roles.ADMIN" },
  { email: "doctor@shifa.demo", nameAr: "د. خالد المنصور", nameEn: "Dr. Khalid Al-Mansour", roleKey: "roles.DOCTOR" },
  { email: "reception@shifa.demo", nameAr: "نورة الحربي", nameEn: "Noura Al-Harbi", roleKey: "roles.RECEPTION" },
  { email: "pharmacy@shifa.demo", nameAr: "عبدالله القحطاني", nameEn: "Abdullah Al-Qahtani", roleKey: "roles.PHARMACIST" },
  { email: "lab@shifa.demo", nameAr: "ريم الدوسري", nameEn: "Reem Al-Dosari", roleKey: "roles.LAB" },
] as const;

const FEATURES = [
  { icon: CalendarClock, ar: "مواعيد وجدول عيادة", en: "Appointments and clinic schedule" },
  { icon: Stethoscope, ar: "سجلات طبية وتشخيصات", en: "Medical records and diagnoses" },
  { icon: Pill, ar: "روشتات وصرف من الصيدلية", en: "Prescriptions and dispensing" },
  { icon: FlaskConical, ar: "طلبات تحاليل ونتائج", en: "Lab orders and results" },
  { icon: ReceiptText, ar: "فواتير ومدفوعات وضريبة", en: "Invoices, payments and VAT" },
] as const;

export default async function LoginPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ callbackUrl?: string }>;
}) {
  const { locale } = await params;
  const { callbackUrl } = await searchParams;
  if (!isLocale(locale)) redirect("/ar/login");
  const l: Locale = locale;
  const t = getT(l);

  const accounts = DEMO_ACCOUNTS.map((a) => ({
    email: a.email,
    name: l === "ar" ? a.nameAr : a.nameEn,
    role: t(a.roleKey as "roles.ADMIN"),
  }));

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden flex-col justify-between overflow-hidden bg-primary p-10 text-primary-foreground lg:flex">
        <div className="absolute inset-0 opacity-15 [background-image:radial-gradient(circle_at_20%_20%,white_0,transparent_45%),radial-gradient(circle_at_80%_70%,white_0,transparent_40%)]" />
        <div className="relative">
          <div className="flex items-center gap-3">
            <span className="flex size-11 items-center justify-center rounded-xl bg-white/15 backdrop-blur">
              <Activity className="size-6" />
            </span>
            <div>
              <p className="text-lg font-bold leading-tight">{t("app.name")}</p>
              <p className="text-xs text-primary-foreground/70">{t("app.product")}</p>
            </div>
          </div>
          <h1 className="mt-12 max-w-sm text-3xl font-bold leading-snug">
            {l === "ar" ? "كل حركة العيادة في شاشة واحدة" : "The whole clinic, on one screen"}
          </h1>
          <p className="mt-3 max-w-sm text-sm text-primary-foreground/75">
            {l === "ar"
              ? "من حجز الموعد إلى الفاتورة والتحليل والصرف، مسار واحد متصل بدون أوراق."
              : "From booking to invoice, lab result and dispensing, one connected path without paper."}
          </p>
          <ul className="mt-8 space-y-3">
            {FEATURES.map((f) => (
              <li key={f.en} className="flex items-center gap-3 text-sm text-primary-foreground/90">
                <f.icon className="size-4 shrink-0" />
                <span>{l === "ar" ? f.ar : f.en}</span>
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-xs text-primary-foreground/60">{t("app.demoNote")}</p>
      </div>

      <div className="flex items-center justify-center p-6">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <span className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <Activity className="size-5" />
            </span>
            <div>
              <p className="font-bold leading-tight">{t("app.name")}</p>
              <p className="text-xs text-muted-foreground">{t("app.product")}</p>
            </div>
          </div>
          <h2 className="text-2xl font-bold">{t("auth.title")}</h2>
          <p className="mb-6 mt-1 text-sm text-muted-foreground">{t("auth.subtitle")}</p>
          <LoginForm
            locale={l}
            demoAccounts={accounts}
            callbackUrl={callbackUrl ?? `/${l}/dashboard`}
            labels={{
              email: t("auth.email"),
              password: t("auth.password"),
              signin: t("auth.signin"),
              error: t("auth.error"),
              demoAccounts: t("auth.demoAccounts"),
              demoHint: t("auth.demoHint"),
            }}
          />
        </div>
      </div>
    </div>
  );
}
