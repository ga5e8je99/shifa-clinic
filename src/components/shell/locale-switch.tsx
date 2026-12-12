"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Languages } from "lucide-react";

export function LocaleSwitch({ target, label }: { target: "ar" | "en"; label: string }) {
  const pathname = usePathname() || "/ar/dashboard";
  const segments = pathname.split("/");
  segments[1] = target;
  return (
    <Link
      href={segments.join("/") || `/${target}/dashboard`}
      className="inline-flex items-center gap-1.5 rounded-lg border border-border px-2.5 py-1.5 text-xs font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground"
    >
      <Languages className="size-3.5" />
      {label}
    </Link>
  );
}
