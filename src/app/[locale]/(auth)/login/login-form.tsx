"use client";

import { useActionState, useState } from "react";
import { authenticate } from "./actions";

interface DemoAccount {
  email: string;
  role: string;
  name: string;
}

export function LoginForm({
  locale,
  labels,
  demoAccounts,
  callbackUrl,
}: {
  locale: string;
  labels: {
    email: string;
    password: string;
    signin: string;
    error: string;
    demoAccounts: string;
    demoHint: string;
  };
  demoAccounts: DemoAccount[];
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
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-ring focus:ring-3 focus:ring-ring/20"
            placeholder="name@clinic.demo"
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="password" className="text-sm font-medium">{labels.password}</label>
          <input
            id="password"
            name="password"
            type="password"
            dir="ltr"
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

      <div className="rounded-xl border border-dashed border-border bg-muted/40 p-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{labels.demoAccounts}</p>
        <p className="mt-1 text-xs text-muted-foreground">{labels.demoHint}</p>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {demoAccounts.map((account) => (
            <button
              key={account.email}
              type="button"
              onClick={() => {
                setEmail(account.email);
                setPassword("Demo@1234");
              }}
              className="rounded-lg border border-border bg-background px-3 py-2 text-start text-xs transition hover:border-primary/50 hover:bg-accent"
            >
              <span className="block font-semibold text-foreground">{account.name}</span>
              <span className="block text-muted-foreground" dir="ltr">{account.email}</span>
              <span className="mt-1 inline-block rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium text-primary">{account.role}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
