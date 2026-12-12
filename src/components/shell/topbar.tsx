import { LogOut } from "lucide-react";
import { signOut } from "@/lib/auth";
import { getT } from "@/lib/dict";
import type { Locale } from "@/lib/locale";
import { otherLocale } from "@/lib/locale";
import { LocaleSwitch } from "./locale-switch";
import type { SessionUser } from "@/lib/session";

export function Topbar({
  locale,
  user,
  roleLabel,
  badge,
  note,
}: {
  locale: Locale;
  user: SessionUser;
  roleLabel: string;
  badge?: string;
  note?: string;
}) {
  const t = getT(locale);
  const target = otherLocale(locale);
  const displayName = locale === "ar" ? user.nameAr || user.name : user.name;

  return (
    <header className="flex h-16 items-center justify-between gap-3 border-b border-border bg-card px-4 lg:px-6">
      <div className="flex min-w-0 items-center gap-2">
        {badge ? (
          <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-semibold text-primary">
            {badge}
          </span>
        ) : (
          <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-semibold text-primary">
            {t("app.product")}
          </span>
        )}
        {note ? (
          <span className="hidden truncate text-xs text-muted-foreground sm:block">{note}</span>
        ) : null}
      </div>
      <div className="flex items-center gap-2">
        <LocaleSwitch target={target} label={target === "ar" ? "العربية" : "English"} />
        <div className="hidden text-end sm:block">
          <p className="text-sm font-semibold leading-tight">{displayName}</p>
          <p className="text-[11px] text-muted-foreground">{roleLabel}</p>
        </div>
        <div className="flex size-9 items-center justify-center rounded-full bg-primary/10 text-sm font-bold text-primary">
          {displayName.trim().charAt(0)}
        </div>
        <form
          action={async () => {
            "use server";
            await signOut({ redirectTo: `/${locale}/login` });
          }}
        >
          <button
            type="submit"
            title={t("auth.logout")}
            className="inline-flex size-9 items-center justify-center rounded-lg border border-border text-muted-foreground transition hover:bg-muted hover:text-foreground"
          >
            <LogOut className="size-4" />
          </button>
        </form>
      </div>
    </header>
  );
}
