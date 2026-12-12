"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { nextInvoiceNumber } from "@/lib/ids";
import { requirePermission } from "@/lib/session";
import type { PaymentMethod } from "@prisma/client";

export async function createInvoice(formData: FormData) {
  const locale = String(formData.get("locale") ?? "ar");
  const user = await requirePermission(locale, "invoices.write");
  const patientId = String(formData.get("patientId") ?? "");
  const encounterId = String(formData.get("encounterId") ?? "") || null;
  const descriptions = formData.getAll("description").map(String);
  const descriptionsAr = formData.getAll("descriptionAr").map(String);
  const quantities = formData.getAll("quantity").map((q) => Number(q) || 1);
  const prices = formData.getAll("unitPrice").map((p) => Number(p) || 0);

  if (!patientId || descriptions.length === 0) redirect(`/${locale}/invoices/new?error=required`);

  const items = descriptions
    .map((description, i) => ({
      description: description.trim() || "Service",
      descriptionAr: (descriptionsAr[i] ?? "").trim() || null,
      quantity: quantities[i] ?? 1,
      unitPrice: prices[i] ?? 0,
      total: (quantities[i] ?? 1) * (prices[i] ?? 0),
    }))
    .filter((it) => it.unitPrice > 0 || it.description !== "Service");

  const subtotal = items.reduce((acc, it) => acc + it.total, 0);
  const discount = Number(formData.get("discount") ?? 0) || 0;
  const clinic = await db.clinic.findFirst();
  const taxRate = Number(clinic?.taxRate ?? 15);
  const taxable = Math.max(0, subtotal - discount);
  const taxAmount = Math.round(taxable * taxRate) / 100;
  const total = Math.round((taxable + taxAmount) * 100) / 100;

  const invoice = await db.invoice.create({
    data: {
      number: await nextInvoiceNumber(),
      patientId,
      encounterId,
      subtotal,
      discount,
      taxRate,
      taxAmount,
      total,
      notes: String(formData.get("notes") ?? "") || null,
      items: { create: items },
    },
  });

  await db.auditLog.create({
    data: { userId: user.id, userName: user.name, action: "invoice.create", entity: "Invoice", entityId: invoice.id, detail: invoice.number },
  });

  revalidatePath(`/${locale}/invoices`);
  redirect(`/${locale}/invoices/${invoice.id}`);
}

export async function addPayment(formData: FormData) {
  const locale = String(formData.get("locale") ?? "ar");
  const user = await requirePermission(locale, "invoices.write");
  const invoiceId = String(formData.get("invoiceId") ?? "");
  const amount = Number(formData.get("amount") ?? 0);
  if (!invoiceId || !(amount > 0)) redirect(`/${locale}/invoices/${invoiceId}`);

  const invoice = await db.invoice.findUnique({ where: { id: invoiceId } });
  if (!invoice || invoice.status === "CANCELLED") redirect(`/${locale}/invoices`);

  await db.payment.create({
    data: {
      invoiceId,
      amount,
      method: (String(formData.get("method") ?? "CASH") as PaymentMethod),
      reference: String(formData.get("reference") ?? "") || null,
      receivedById: user.id,
    },
  });

  const paid = Number(invoice.paidAmount) + amount;
  const status = paid >= Number(invoice.total) ? "PAID" : paid > 0 ? "PARTIAL" : "UNPAID";
  await db.invoice.update({ where: { id: invoiceId }, data: { paidAmount: paid, status } });

  await db.auditLog.create({
    data: { userId: user.id, userName: user.name, action: "invoice.payment", entity: "Invoice", entityId: invoiceId, detail: `${amount}` },
  });

  revalidatePath(`/${locale}/invoices/${invoiceId}`);
  revalidatePath(`/${locale}/invoices`);
}

export async function cancelInvoice(formData: FormData) {
  const locale = String(formData.get("locale") ?? "ar");
  await requirePermission(locale, "invoices.write");
  const invoiceId = String(formData.get("invoiceId") ?? "");
  await db.invoice.update({ where: { id: invoiceId }, data: { status: "CANCELLED" } });
  revalidatePath(`/${locale}/invoices/${invoiceId}`);
}
