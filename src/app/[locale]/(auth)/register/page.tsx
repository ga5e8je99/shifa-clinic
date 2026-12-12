import { redirect } from "next/navigation";
import { getT } from "@/lib/dict";
import { isLocale, type Locale } from "@/lib/locale";
import { AuthShell } from "../auth-shell";
import { RegisterForm } from "./register-form";

export default async function RegisterPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) redirect("/ar/register");
  const l: Locale = locale;
  const t = getT(l);

  return (
    <AuthShell
      locale={l}
      title={t("auth.registerTitle")}
      subtitle={t("auth.registerSubtitle")}
    >
      <RegisterForm
        locale={l}
        labels={{
          fullName: t("auth.fullName"),
          fullNamePlaceholder: t("auth.fullNamePlaceholder"),
          phone: t("auth.phone"),
          phonePlaceholder: t("auth.phonePlaceholder"),
          gender: t("auth.gender"),
          male: t("patients.male"),
          female: t("patients.female"),
          dob: t("auth.dob"),
          email: t("auth.email"),
          password: t("auth.password"),
          passwordHint: t("auth.passwordHint"),
          confirmPassword: t("auth.confirmPassword"),
          submit: t("auth.registerButton"),
          staffNotice: t("auth.staffNotice"),
          hasAccount: t("auth.hasAccount"),
          signin: t("auth.signin"),
          errors: {
            nameRequired: t("auth.error.nameRequired"),
            phoneRequired: t("auth.error.phoneRequired"),
            dobRequired: t("auth.error.dobRequired"),
            emailInvalid: t("auth.error.emailInvalid"),
            passwordShort: t("auth.error.passwordShort"),
            passwordMismatch: t("auth.error.passwordMismatch"),
            emailExists: t("auth.error.emailExists"),
            generic: t("auth.error.generic"),
          },
        }}
      />
    </AuthShell>
  );
}
