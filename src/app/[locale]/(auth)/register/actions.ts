"use server";

import { AuthError } from "next-auth";
import bcryptjs from "bcryptjs";
import { z } from "zod";
import type { Gender } from "@prisma/client";
import { signIn } from "@/lib/auth";
import { db } from "@/lib/db";
import { isLocale } from "@/lib/locale";

export type RegisterErrorCode =
  | "nameRequired"
  | "phoneRequired"
  | "dobRequired"
  | "emailInvalid"
  | "passwordShort"
  | "passwordMismatch"
  | "emailExists"
  | "generic";

const emailSchema = z.string().email();

export async function registerAccount(
  _prev: RegisterErrorCode | undefined,
  formData: FormData,
): Promise<RegisterErrorCode | undefined> {
  const rawLocale = String(formData.get("locale") ?? "ar");
  const locale = isLocale(rawLocale) ? rawLocale : "ar";

  const name = String(formData.get("name") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const rawGender = String(formData.get("gender") ?? "MALE");
  const gender: Gender = rawGender === "FEMALE" ? "FEMALE" : "MALE";
  const rawDob = String(formData.get("dateOfBirth") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");

  if (name.length < 2 || name.length > 100) {
    return "nameRequired";
  }
  if (phone.length < 6 || phone.length > 30) {
    return "phoneRequired";
  }
  const dateOfBirth = new Date(rawDob);
  const now = new Date();
  if (
    !rawDob ||
    Number.isNaN(dateOfBirth.getTime()) ||
    dateOfBirth > now ||
    dateOfBirth.getFullYear() < 1900
  ) {
    return "dobRequired";
  }
  if (!emailSchema.safeParse(email).success) {
    return "emailInvalid";
  }
  if (password.length < 8 || password.length > 128) {
    return "passwordShort";
  }
  if (password !== confirmPassword) {
    return "passwordMismatch";
  }

  const existing = await db.user.findUnique({ where: { email }, select: { id: true } });
  if (existing) {
    return "emailExists";
  }

  const passwordHash = await bcryptjs.hash(password, 10);
  let redirectTarget = `/${locale}/portal`;

  try {
    await db.$transaction(async (tx) => {
      const userCount = await tx.user.count();

      if (userCount === 0) {
        const admin = await tx.user.create({
          data: {
            email,
            passwordHash,
            name,
            nameAr: name,
            role: "ADMIN",
            active: true,
            locale,
          },
        });
        await tx.auditLog.create({
          data: {
            userId: admin.id,
            userName: admin.name,
            action: "REGISTER",
            entity: "User",
            entityId: admin.id,
            detail: "Initial ADMIN bootstrap registration",
          },
        });
        redirectTarget = `/${locale}/dashboard`;
        return;
      }

      const latest = await tx.patient.findFirst({
        orderBy: { mrn: "desc" },
        select: { mrn: true },
      });
      const lastNum = latest ? Number(latest.mrn.replace(/^MRN-/, "")) || 0 : 0;
      const mrn = `MRN-${String(lastNum + 1).padStart(5, "0")}`;

      const patient = await tx.patient.create({
        data: {
          mrn,
          name,
          nameAr: name,
          gender,
          dateOfBirth,
          phone,
          email,
          active: true,
        },
      });

      const created = await tx.user.create({
        data: {
          email,
          passwordHash,
          name,
          nameAr: name,
          role: "PATIENT",
          patientId: patient.id,
          active: true,
          locale,
        },
      });

      await tx.auditLog.create({
        data: {
          userId: created.id,
          userName: created.name,
          action: "REGISTER",
          entity: "User",
          entityId: created.id,
          detail: `Patient self-registered (${mrn})`,
        },
      });
    });
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      (error as { code?: string }).code === "P2002"
    ) {
      return "emailExists";
    }
    console.error("[registerAccount] DB error:", error);
    return "generic";
  }

  try {
    await signIn("credentials", {
      email,
      password,
      redirectTo: redirectTarget,
    });
    return undefined;
  } catch (error) {
    if (error instanceof AuthError) {
      console.error("[registerAccount] AuthError:", error);
      return "generic";
    }
    throw error;
  }
}
