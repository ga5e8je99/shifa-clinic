"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  Activity,
  CalendarClock,
  FlaskConical,
  Home,
  LocateFixed,
  LogOut,
  MapPin,
  Menu,
  Pill,
  ReceiptText,
  Search,
  X,
} from "lucide-react";
import { LocaleSwitch } from "@/components/shell/locale-switch";
import type { Locale } from "@/lib/locale";

export interface PortalNavLink {
  href: string;
  label: string;
  icon: "home" | "nearby" | "appointments" | "prescriptions" | "labs" | "invoices";
  exact?: boolean;
}

const ICONS = {
  home: Home,
  nearby: MapPin,
  appointments: CalendarClock,
  prescriptions: Pill,
  labs: FlaskConical,
  invoices: ReceiptText,
};

const NAV_GOVERNORATES_AR = [
  "محافظة القاهرة",
  "محافظة الجيزة",
  "محافظة الإسكندرية",
  "محافظة القليوبية",
  "محافظة الشرقية",
  "محافظة الدقهلية",
  "محافظة الغربية",
  "محافظة المنوفية",
  "محافظة البحيرة",
  "محافظة كفر الشيخ",
  "محافظة دمياط",
  "محافظة بورسعيد",
  "محافظة الإسماعيلية",
  "محافظة السويس",
  "محافظة الفيوم",
  "محافظة بني سويف",
  "محافظة المنيا",
  "محافظة أسيوط",
  "محافظة سوهاج",
  "محافظة قنا",
  "محافظة الأقصر",
  "محافظة أسوان",
  "محافظة البحر الأحمر",
  "محافظة مطروح",
  "الرياض",
  "جدة",
  "دبي",
];

const NAV_GOVERNORATES_EN = [
  "Cairo Governorate, Egypt",
  "Giza Governorate, Egypt",
  "Alexandria Governorate, Egypt",
  "Qalyubia Governorate, Egypt",
  "Sharqia Governorate, Egypt",
  "Dakahlia Governorate, Egypt",
  "Gharbia Governorate, Egypt",
  "Monufia Governorate, Egypt",
  "Beheira Governorate, Egypt",
  "Port Said, Egypt",
  "Ismailia, Egypt",
  "Suez, Egypt",
  "Luxor, Egypt",
  "Aswan, Egypt",
  "Riyadh, Saudi Arabia",
  "Jeddah, Saudi Arabia",
  "Dubai, UAE",
];

export function PortalNavbar({
  locale,
  otherLocale,
  appName,
  portalLabel,
  userName,
  logoutLabel,
  links,
  signOutAction,
}: {
  locale: Locale;
  otherLocale: Locale;
  appName: string;
  portalLabel: string;
  userName: string;
  logoutLabel: string;
  links: PortalNavLink[];
  signOutAction: () => Promise<void>;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const isAr = locale === "ar";
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const isActive = (item: PortalNavLink) =>
    item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(item.href + "/");

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    setMobileOpen(false);
    if (!trimmed) {
      router.push(`/${locale}/portal/nearby?auto=1`);
      return;
    }
    router.push(`/${locale}/portal/nearby?q=${encodeURIComponent(trimmed)}`);
  };

  const handleAutoDetect = () => {
    setMobileOpen(false);
    router.push(`/${locale}/portal/nearby?auto=1`);
  };

  const datalistId = "navbar-governorates-list";

  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-18 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <Link href={`/${locale}/portal`} className="group flex shrink-0 items-center gap-2.5">
          <span className="flex size-10 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-sm transition group-hover:scale-105">
            <Activity className="size-5" />
          </span>
          <div className="hidden sm:block">
            <span className="block text-base font-extrabold leading-tight tracking-tight text-foreground">
              {appName}
            </span>
            <span className="block text-[11px] font-medium text-muted-foreground">
              {portalLabel}
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-0.5 xl:flex">
          {links.map((item) => {
            const Icon = ICONS[item.icon];
            const active = isActive(item);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                  active
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                <Icon className="size-3.5" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Navbar Search Bar */}
        <form
          onSubmit={handleSearchSubmit}
          className="flex min-w-0 flex-1 items-center gap-1 rounded-full border border-input bg-card p-1 shadow-xs transition focus-within:border-primary focus-within:ring-3 focus-within:ring-primary/15 sm:max-w-sm"
        >
          <Search className="ms-2.5 size-4 shrink-0 text-muted-foreground" />
          <input
            type="text"
            list={datalistId}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              isAr ? "ابحث بمحافظتك عن مستشفى، عيادة، صيدلية..." : "Search governorate for care..."
            }
            className="h-8 min-w-0 flex-1 bg-transparent px-1.5 text-xs text-foreground outline-none placeholder:text-muted-foreground"
          />
          <button
            type="button"
            onClick={handleAutoDetect}
            title={isAr ? "محافظتي الحالية" : "My Governorate"}
            aria-label={isAr ? "محافظتي الحالية" : "My Governorate"}
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-full text-primary transition hover:bg-primary/10"
          >
            <LocateFixed className="size-4" />
          </button>
          <button
            type="submit"
            className="inline-flex h-8 shrink-0 items-center rounded-full bg-primary px-3 text-xs font-semibold text-primary-foreground transition hover:bg-primary/90"
          >
            {isAr ? "بحث" : "Go"}
          </button>
        </form>

        <datalist id={datalistId}>
          {(isAr ? NAV_GOVERNORATES_AR : NAV_GOVERNORATES_EN).map((g) => (
            <option key={g} value={g} />
          ))}
        </datalist>

        {/* Right Controls */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <LocaleSwitch
            target={otherLocale}
            label={otherLocale === "ar" ? "العربية" : "English"}
          />

          <div className="hidden items-center gap-2 rounded-full border border-border/70 bg-card px-2 py-1 md:flex">
            <span className="flex size-7 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
              {userName.trim().charAt(0)}
            </span>
            <span className="max-w-[100px] truncate text-xs font-semibold text-foreground">
              {userName}
            </span>
          </div>

          <form action={signOutAction}>
            <button
              type="submit"
              title={logoutLabel}
              className="inline-flex size-9 items-center justify-center rounded-full border border-border text-muted-foreground transition hover:border-destructive/40 hover:bg-destructive/10 hover:text-destructive"
            >
              <LogOut className="size-4" />
            </button>
          </form>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Menu"
            className="inline-flex size-9 items-center justify-center rounded-full border border-border text-foreground xl:hidden"
          >
            {mobileOpen ? <X className="size-4" /> : <Menu className="size-4" />}
          </button>
        </div>
      </div>

      {/* Tablet/Mobile Dropdown */}
      {mobileOpen ? (
        <div className="animate-fade-up border-t border-border/60 bg-card px-4 py-3 xl:hidden">
          <nav className="grid gap-1 sm:grid-cols-2 md:grid-cols-3">
            {links.map((item) => {
              const Icon = ICONS[item.icon];
              const active = isActive(item);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                    active
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  }`}
                >
                  <Icon className="size-4" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      ) : null}
    </header>
  );
}
