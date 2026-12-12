"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { registerAccount, type RegisterErrorCode } from "./actions";

export function RegisterForm({
  locale,
  labels,
}: {
  locale: string;
  labels: {
    fullName: string;
    fullNamePlaceholder: string;
    phone: string;
    phonePlaceholder: string;
    gender: string;
    male: string;
    female: string;
    dob: string;
    email: string;
    password: string;
    passwordHint: string;
    confirmPassword: string;
    submit: string;
    staffNotice: string;
    hasAccount: string;
    signin: string;
    errors: Record<RegisterErrorCode, string>;
  };
}) {
  const [state, formAction, pending] = useActionState(registerAccount, undefined);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [gender, setGender] = useState<"MALE" | "FEMALE">("MALE");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  return (
    <div className="space-y-5">
      <form action={formAction} className="space-y-3.5">
        <input type="hidden" name="locale" value={locale} />
        <div className="space-y-1.5">
          <label htmlFor="name" className="text-sm font-medium">{labels.fullName}</label>
          <input
            id="name"
            name="name"
            type="text"
            autoComplete="name"
            required
            minLength={2}
            maxLength={100}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={labels.fullNamePlaceholder}
            className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-ring focus:ring-3 focus:ring-ring/20"
          />
        </div>

        <div className="grid gap-3.5 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="phone" className="text-sm font-medium">{labels.phone}</label>
            <input
              id="phone"
              name="phone"
              type="tel"
              dir="ltr"
              autoComplete="tel"
              required
              minLength={6}
              maxLength={30}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder={labels.phonePlaceholder}
              className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-ring focus:ring-3 focus:ring-ring/20"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="gender" className="text-sm font-medium">{labels.gender}</label>
            <select
              id="gender"
              name="gender"
              value={gender}
              onChange={(e) => setGender(e.target.value === "FEMALE" ? "FEMALE" : "MALE")}
              className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-ring focus:ring-3 focus:ring-ring/20"
            >
              <option value="MALE">{labels.male}</option>
              <option value="FEMALE">{labels.female}</option>
            </select>
          </div>
        </div>

        <div className="grid gap-3.5 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="dateOfBirth" className="text-sm font-medium">{labels.dob}</label>
            <input
              id="dateOfBirth"
              name="dateOfBirth"
              type="date"
              dir="ltr"
              required
              value={dateOfBirth}
              onChange={(e) => setDateOfBirth(e.target.value)}
              className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-ring focus:ring-3 focus:ring-ring/20"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="email" className="text-sm font-medium">{labels.email}</label>
            <input
              id="email"
              name="email"
              type="email"
              dir="ltr"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@clinic.com"
              className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-ring focus:ring-3 focus:ring-ring/20"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="password" className="text-sm font-medium">{labels.password}</label>
            <span className="text-xs text-muted-foreground">{labels.passwordHint}</span>
          </div>
          <input
            id="password"
            name="password"
            type="password"
            dir="ltr"
            autoComplete="new-password"
            required
            minLength={8}
            maxLength={128}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-ring focus:ring-3 focus:ring-ring/20"
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="confirmPassword" className="text-sm font-medium">{labels.confirmPassword}</label>
          <input
            id="confirmPassword"
            name="confirmPassword"
            type="password"
            dir="ltr"
            autoComplete="new-password"
            required
            minLength={8}
            maxLength={128}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-ring focus:ring-3 focus:ring-ring/20"
          />
        </div>

        {state ? (
          <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {labels.errors[state]}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={pending}
          className="h-10 w-full rounded-lg bg-primary text-sm font-semibold text-primary-foreground transition hover:bg-primary/90 disabled:opacity-60"
        >
          {pending ? "…" : labels.submit}
        </button>
      </form>

      <p className="rounded-lg bg-muted/60 px-3 py-2 text-xs text-muted-foreground">
        {labels.staffNotice}
      </p>

      <p className="text-center text-sm text-muted-foreground">
        {labels.hasAccount}{" "}
        <Link
          href={`/${locale}/login`}
          className="font-semibold text-primary underline-offset-4 hover:underline"
        >
          {labels.signin}
        </Link>
      </p>
    </div>
  );
}
