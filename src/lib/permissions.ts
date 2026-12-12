import type { Role } from "@prisma/client";

export const PERMISSIONS = [
  "patients.read", "patients.write",
  "doctors.read", "doctors.write",
  "appointments.read", "appointments.write",
  "encounters.read", "encounters.write",
  "prescriptions.read", "prescriptions.write", "prescriptions.dispense",
  "labs.read", "labs.write",
  "invoices.read", "invoices.write",
  "pharmacy.read", "pharmacy.write",
  "reports.read",
  "settings.read", "settings.write",
  "users.read", "users.write",
  "portal.access",
] as const;

export type Permission = (typeof PERMISSIONS)[number];

const ALL_STAFF: Permission[] = PERMISSIONS.filter((p) => p !== "portal.access");

export const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  ADMIN: ALL_STAFF,
  DOCTOR: [
    "patients.read", "patients.write",
    "doctors.read",
    "appointments.read", "appointments.write",
    "encounters.read", "encounters.write",
    "prescriptions.read", "prescriptions.write",
    "labs.read", "labs.write",
    "invoices.read",
    "pharmacy.read",
    "reports.read",
    "settings.read",
  ],
  NURSE: [
    "patients.read", "patients.write",
    "doctors.read",
    "appointments.read", "appointments.write",
    "encounters.read", "encounters.write",
    "prescriptions.read",
    "labs.read", "labs.write",
    "pharmacy.read",
  ],
  RECEPTION: [
    "patients.read", "patients.write",
    "doctors.read",
    "appointments.read", "appointments.write",
    "encounters.read",
    "prescriptions.read",
    "labs.read",
    "invoices.read", "invoices.write",
    "reports.read",
  ],
  PHARMACIST: [
    "patients.read",
    "doctors.read",
    "prescriptions.read", "prescriptions.dispense",
    "pharmacy.read", "pharmacy.write",
    "reports.read",
  ],
  LAB: [
    "patients.read",
    "doctors.read",
    "labs.read", "labs.write",
    "reports.read",
  ],
  PATIENT: ["portal.access"],
};

export function permissionsFor(role: Role): Permission[] {
  return ROLE_PERMISSIONS[role] ?? [];
}

export function can(role: Role | undefined, permission: Permission): boolean {
  if (!role) return false;
  return permissionsFor(role).includes(permission);
}
