"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity, CalendarClock, FileText, FlaskConical, LayoutDashboard, Pill,
  ReceiptText, Settings, Stethoscope, Users, UserRound, BarChart3,
} from "lucide-react";
import type { MsgKey } from "@/lib/dict";

export interface NavItem {
  key: MsgKey;
  href: string;
  icon: string;
  exact?: boolean;
}

const ICONS: Record<string, typeof LayoutDashboard> = {
  dashboard: LayoutDashboard,
  patients: UserRound,
  appointments: CalendarClock,
  encounters: FileText,
  prescriptions: Pill,
  labs: FlaskConical,
  invoices: ReceiptText,
  pharmacy: Pill,
  doctors: Stethoscope,
  reports: BarChart3,
  settings: Settings,
  users: Users,
};

export function Sidebar({
  items,
  locale,
  labels,
  appName,
  appProduct,
}: {
  items: NavItem[];
  locale: string;
  labels: Record<string, string>;
  appName: string;
  appProduct: string;
}) {
  const pathname = usePathname();
  const active = (item: NavItem) =>
    item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(item.href + "/");

  return (
    <aside className="hidden w-60 shrink-0 border-e border-border bg-card lg:block">
      <div className="flex h-16 items-center gap-2.5 border-b border-border px-5">
        <span className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <Activity className="size-5" />
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-bold leading-tight">{appName}</p>
          <p className="truncate text-[11px] text-muted-foreground">{appProduct}</p>
        </div>
      </div>
      <nav className="flex flex-col gap-0.5 p-3">
        {items.map((item) => {
          const Icon = ICONS[item.icon] ?? LayoutDashboard;
          const isActive = active(item);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition ${
                isActive
                  ? "bg-primary/10 font-semibold text-primary"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              <Icon className="size-4 shrink-0" />
              <span className="truncate">{labels[item.key]}</span>
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}

export function MobileNav({ items, labels }: { items: NavItem[]; labels: Record<string, string> }) {
  const pathname = usePathname();
  return (
    <div className="flex gap-1 overflow-x-auto border-b border-border bg-card px-3 py-2 lg:hidden">
      {items.map((item) => {
        const Icon = ICONS[item.icon] ?? LayoutDashboard;
        const isActive = item.exact
          ? pathname === item.href
          : pathname === item.href || pathname.startsWith(item.href + "/");
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs ${
              isActive ? "bg-primary/10 font-semibold text-primary" : "text-muted-foreground"
            }`}
          >
            <Icon className="size-3.5" />
            {labels[item.key]}
          </Link>
        );
      })}
    </div>
  );
}
