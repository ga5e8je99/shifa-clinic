"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { authenticate } from "./actions";

export function LoginForm({
  locale,
  labels,
  callbackUrl,
}: {
  locale: string;
  labels: {
    email: string;
    password: string;
    signin: string;
    error: string;
    noAccount: string;
    createAccount: string;
  };
  callbackUrl: string;
}) {
  const [state, formAction, pending] = useActionState(authenticate, undefined);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  return (
    <div className="space-y-6">
      <form action={formAction} className="space-y-4">
        <input type="hidden" name="callbackUrl" value={callbackUrl} />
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
            className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-ring focus:ring-3 focus:ring-ring/20"
            placeholder="name@clinic.com"
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="password" className="text-sm font-medium">{labels.password}</label>
          <input
            id="password"
            name="password"
            type="password"
            dir="ltr"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-ring focus:ring-3 focus:ring-ring/20"
          />
        </div>
        {state === "invalid" ? (
          <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">{labels.error}</p>
        ) : null}
        <button
          type="submit"
          disabled={pending}
          className="h-10 w-full rounded-lg bg-primary text-sm font-semibold text-primary-foreground transition hover:bg-primary/90 disabled:opacity-60"
        >
          {pending ? "…" : labels.signin}
        </button>
      </form>

      <p className="text-center text-sm text-muted-foreground">
        {labels.noAccount}{" "}
        <Link
          href={`/${locale}/register`}
          className="font-semibold text-primary underline-offset-4 hover:underline"
        >
          {labels.createAccount}
        </Link>
      </p>
    </div>
  );
}
