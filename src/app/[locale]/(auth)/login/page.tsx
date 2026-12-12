import { redirect } from "next/navigation";
import { getT } from "@/lib/dict";
import { isLocale, type Locale } from "@/lib/locale";
import { AuthShell } from "../auth-shell";
import { LoginForm } from "./login-form";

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

  return (
    <AuthShell locale={l} title={t("auth.title")} subtitle={t("auth.subtitle")}>
      <LoginForm
        locale={l}
        callbackUrl={callbackUrl ?? `/${l}/dashboard`}
        labels={{
          email: t("auth.email"),
          password: t("auth.password"),
          signin: t("auth.signin"),
          error: t("auth.error"),
          noAccount: t("auth.noAccount"),
          createAccount: t("auth.createAccount"),
        }}
      />
    </AuthShell>
  );
}
