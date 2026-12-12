"use server";

import { AuthError } from "next-auth";
import { signIn } from "@/lib/auth";

export async function authenticate(_prev: string | undefined, formData: FormData) {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  const callbackUrl = String(formData.get("callbackUrl") ?? "") || "/ar/dashboard";
  try {
    await signIn("credentials", { email, password, redirectTo: callbackUrl });
    return undefined;
  } catch (error) {
    if (error instanceof AuthError) {
      return "invalid";
    }
    throw error;
  }
}
