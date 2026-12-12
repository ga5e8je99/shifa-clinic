"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/session";
import type { StockMovementType } from "@prisma/client";

export async function createDrug(formData: FormData) {
  const locale = String(formData.get("locale") ?? "ar");
  const user = await requirePermission(locale, "pharmacy.write");
  const name = String(formData.get("name") ?? "").trim();
  const nameAr = String(formData.get("nameAr") ?? "").trim() || name;
  if (!name) redirect(`/${locale}/pharmacy/new?error=required`);

  const count = await db.drug.count();
  const drug = await db.drug.create({
    data: {
      sku: String(formData.get("sku") ?? "").trim() || `SKU-${String(count + 1).padStart(4, "0")}`,
      name,
      nameAr,
      form: String(formData.get("form") ?? "Tablet"),
      strength: String(formData.get("strength") ?? ""),
      unitPrice: Number(formData.get("unitPrice") ?? 0),
      costPrice: Number(formData.get("costPrice") ?? 0),
      stockQty: Number(formData.get("stockQty") ?? 0),
      reorderLevel: Number(formData.get("reorderLevel") ?? 20),
      supplier: String(formData.get("supplier") ?? "") || null,
      expiryDate: String(formData.get("expiryDate") ?? "") ? new Date(String(formData.get("expiryDate"))) : null,
    },
  });

  await db.stockMovement.create({
    data: { drugId: drug.id, type: "IN", quantity: drug.stockQty, reason: "Initial stock", userId: user.id },
  });

  revalidatePath(`/${locale}/pharmacy`);
  redirect(`/${locale}/pharmacy/${drug.id}`);
}

export async function adjustStock(formData: FormData) {
  const locale = String(formData.get("locale") ?? "ar");
  const user = await requirePermission(locale, "pharmacy.write");
  const drugId = String(formData.get("drugId") ?? "");
  const type = String(formData.get("type") ?? "IN") as StockMovementType;
  const quantity = Math.abs(Number(formData.get("quantity") ?? 0));
  const reason = String(formData.get("reason") ?? "") || null;
  if (!drugId || !quantity) redirect(`/${locale}/pharmacy/${drugId}`);

  const drug = await db.drug.findUnique({ where: { id: drugId } });
  if (!drug) redirect(`/${locale}/pharmacy`);

  const delta = type === "IN" ? quantity : type === "OUT" ? -quantity : quantity - drug.stockQty;
  await db.drug.update({ where: { id: drugId }, data: { stockQty: { increment: delta } } });
  await db.stockMovement.create({
    data: { drugId, type, quantity: type === "ADJUST" ? delta : quantity, reason, userId: user.id },
  });

  revalidatePath(`/${locale}/pharmacy`);
  revalidatePath(`/${locale}/pharmacy/${drugId}`);
}
