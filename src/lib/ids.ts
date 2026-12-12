import { db } from "@/lib/db";

export async function nextPatientMrn(): Promise<string> {
  const count = await db.patient.count();
  return `MRN-${String(count + 1).padStart(5, "0")}`;
}

export async function nextInvoiceNumber(): Promise<string> {
  const year = new Date().getFullYear();
  const count = await db.invoice.count();
  return `INV-${year}-${String(count + 1).padStart(5, "0")}`;
}

export async function nextPrescriptionCode(): Promise<string> {
  const count = await db.prescription.count();
  return `RX-${String(count + 1).padStart(5, "0")}`;
}

export async function nextLabCode(): Promise<string> {
  const count = await db.labOrder.count();
  return `LAB-${String(count + 1).padStart(5, "0")}`;
}

export async function nextDoctorCode(): Promise<string> {
  const count = await db.doctor.count();
  return `DR-${String(count + 1).padStart(3, "0")}`;
}
