import type { ReactNode } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 className="text-xl font-bold tracking-tight">{title}</h1>
        {subtitle ? <p className="mt-0.5 text-sm text-muted-foreground">{subtitle}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

export function StatCard({
  label,
  value,
  hint,
  icon,
  tone = "default",
}: {
  label: string;
  value: string;
  hint?: string;
  icon?: ReactNode;
  tone?: "default" | "success" | "warning" | "danger" | "info";
}) {
  const toneClass = {
    default: "bg-primary/10 text-primary",
    success: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    warning: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
    danger: "bg-destructive/10 text-destructive",
    info: "bg-sky-500/10 text-sky-600 dark:text-sky-400",
  }[tone];

  return (
    <div className="rounded-xl bg-card p-4 ring-1 ring-foreground/10">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium text-muted-foreground">{label}</p>
        {icon ? <span className={cn("flex size-8 items-center justify-center rounded-lg", toneClass)}>{icon}</span> : null}
      </div>
      <p className="mt-2 text-xl font-bold leading-tight tabular-nums break-words">{value}</p>
      {hint ? <p className="mt-0.5 text-[11px] text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

const TONES: Record<string, string> = {
  success: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  warning: "bg-amber-500/10 text-amber-700 dark:text-amber-400",
  danger: "bg-destructive/10 text-destructive",
  info: "bg-sky-500/10 text-sky-700 dark:text-sky-400",
  neutral: "bg-muted text-muted-foreground",
  primary: "bg-primary/10 text-primary",
};

export function statusTone(status: string): keyof typeof TONES {
  switch (status) {
    case "COMPLETED":
    case "PAID":
    case "DISPENSED":
      return "success";
    case "CHECKED_IN":
    case "IN_PROGRESS":
    case "PARTIAL":
    case "COLLECTED":
      return "warning";
    case "CANCELLED":
    case "NO_SHOW":
    case "OUT":
      return "danger";
    case "SCHEDULED":
    case "ORDERED":
    case "OPEN":
    case "ACTIVE":
    case "UNPAID":
      return "info";
    default:
      return "neutral";
  }
}

export function StatusBadge({ label, status }: { label: string; status: string }) {
  return (
    <span className={cn("inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold", TONES[statusTone(status)])}>
      {label}
    </span>
  );
}

export function EmptyState({ label, hint }: { label: string; hint?: string }) {
  return (
    <div className="rounded-xl border border-dashed border-border bg-card/50 p-8 text-center">
      <p className="text-sm font-medium text-muted-foreground">{label}</p>
      {hint ? <p className="mt-1 text-xs text-muted-foreground/80">{hint}</p> : null}
    </div>
  );
}

export function Field({ label, children, hint, className }: { label: string; children: ReactNode; hint?: string; className?: string }) {
  return (
    <label className={cn("block space-y-1.5", className)}>
      <span className="block text-xs font-medium text-muted-foreground">{label}</span>
      {children}
      {hint ? <span className="block text-[11px] text-muted-foreground/80">{hint}</span> : null}
    </label>
  );
}

export const inputClass =
  "h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none transition focus:border-ring focus:ring-3 focus:ring-ring/20 disabled:opacity-60";
export const textareaClass =
  "w-full rounded-lg border border-input bg-background px-2.5 py-2 text-sm outline-none transition focus:border-ring focus:ring-3 focus:ring-ring/20";

export function SimpleTable({ head, children }: { head: string[]; children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-xl bg-card ring-1 ring-foreground/10">
      <table className="w-full min-w-[640px] text-sm">
        <thead>
          <tr className="border-b border-border bg-muted/40 text-start">
            {head.map((h) => (
              <th key={h} className="whitespace-nowrap px-3 py-2.5 text-start text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">{children}</tbody>
      </table>
    </div>
  );
}

export function Pagination({
  page,
  pages,
  total,
  makeHref,
  labels,
}: {
  page: number;
  pages: number;
  total: number;
  makeHref: (page: number) => string;
  labels: { of: string; next: string; prev: string };
}) {
  if (pages <= 1) return null;
  return (
    <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
      <span>
        {page} {labels.of} {pages} · {total}
      </span>
      <div className="flex gap-2">
        {page > 1 ? (
          <Link href={makeHref(page - 1)} className="rounded-lg border border-border px-2.5 py-1 hover:bg-muted">
            {labels.prev}
          </Link>
        ) : null}
        {page < pages ? (
          <Link href={makeHref(page + 1)} className="rounded-lg border border-border px-2.5 py-1 hover:bg-muted">
            {labels.next}
          </Link>
        ) : null}
      </div>
    </div>
  );
}
