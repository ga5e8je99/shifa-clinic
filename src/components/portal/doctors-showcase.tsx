"use client";

import { useMemo, useState } from "react";
import {
  Baby,
  Bone,
  CalendarClock,
  DoorOpen,
  HeartPulse,
  Search,
  Sparkles,
  Stethoscope,
  X,
} from "lucide-react";
import { bookPatientAppointment } from "@/app/[locale]/(portal)/portal/appointments/actions";
import { SubmitButton } from "@/components/app/submit-button";

export interface PortalDepartment {
  id: string;
  name: string;
  nameAr: string;
  color: string;
}

export interface PortalDoctor {
  id: string;
  name: string;
  nameAr: string;
  specialty: string;
  specialtyAr: string;
  feeFormatted: string;
  room: string | null;
  departmentId: string;
  departmentName: string;
  departmentNameAr: string;
  departmentColor: string;
}

const PREVIEW_SPECIALTIES = [
  { icon: Stethoscope, ar: "الباطنة والطب العام", en: "Internal Medicine", color: "bg-sky-500/10 text-sky-600" },
  { icon: HeartPulse, ar: "أمراض القلب", en: "Cardiology", color: "bg-rose-500/10 text-rose-600" },
  { icon: Baby, ar: "طب الأطفال", en: "Pediatrics", color: "bg-amber-500/10 text-amber-600" },
  { icon: Bone, ar: "العظام والمفاصل", en: "Orthopedics", color: "bg-emerald-500/10 text-emerald-600" },
] as const;

function defaultAppointmentInput(): string {
  const d = new Date(Date.now() + 24 * 60 * 60 * 1000);
  d.setHours(10, 0, 0, 0);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function DoctorsShowcase({
  locale,
  departments,
  doctors,
  labels,
}: {
  locale: "ar" | "en";
  departments: PortalDepartment[];
  doctors: PortalDoctor[];
  labels: {
    allDepartments: string;
    searchPlaceholder: string;
    bookNow: string;
    feeLabel: string;
    roomLabel: string;
    noDoctorsYet: string;
    noDoctorsHint: string;
    noMatch: string;
    modalTitle: string;
    when: string;
    type: string;
    reason: string;
    reasonPlaceholder: string;
    confirmBooking: string;
    cancel: string;
    types: {
      CONSULTATION: string;
      FOLLOW_UP: string;
      PROCEDURE: string;
      TELEMEDICINE: string;
    };
  };
}) {
  const isAr = locale === "ar";
  const [selectedDept, setSelectedDept] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [bookingDoctor, setBookingDoctor] = useState<PortalDoctor | null>(null);
  const defaultWhen = useMemo(() => defaultAppointmentInput(), []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return doctors.filter((doc) => {
      if (selectedDept !== "all" && doc.departmentId !== selectedDept) return false;
      if (!q) return true;
      return (
        doc.name.toLowerCase().includes(q) ||
        doc.nameAr.toLowerCase().includes(q) ||
        doc.specialty.toLowerCase().includes(q) ||
        doc.specialtyAr.toLowerCase().includes(q) ||
        doc.departmentName.toLowerCase().includes(q) ||
        doc.departmentNameAr.toLowerCase().includes(q)
      );
    });
  }, [doctors, selectedDept, search]);

  if (doctors.length === 0) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PREVIEW_SPECIALTIES.map((sp, idx) => {
            const Icon = sp.icon;
            return (
              <div
                key={sp.en}
                style={{ animationDelay: `${idx * 70}ms` }}
                className="animate-fade-up flex items-center gap-3.5 rounded-3xl border border-border/70 bg-card p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
              >
                <span className={`flex size-12 shrink-0 items-center justify-center rounded-2xl ${sp.color}`}>
                  <Icon className="size-6" />
                </span>
                <div>
                  <p className="text-sm font-bold text-foreground">{isAr ? sp.ar : sp.en}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {isAr ? "قريباً للحجز المباشر" : "Available once doctors join"}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="rounded-3xl border border-dashed border-border bg-card/60 px-6 py-8 text-center">
          <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Stethoscope className="size-6" />
          </div>
          <p className="mt-3 text-sm font-bold text-foreground">{labels.noDoctorsYet}</p>
          <p className="mx-auto mt-1 max-w-md text-xs text-muted-foreground">{labels.noDoctorsHint}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Filter Bar */}
      <div className="flex flex-col gap-3 rounded-3xl border border-border/70 bg-card p-4 shadow-sm md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedDept("all")}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition ${
              selectedDept === "all"
                ? "bg-primary text-primary-foreground shadow-sm"
                : "bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
          >
            <Sparkles className="size-3.5" />
            <span>{labels.allDepartments}</span>
            <span
              className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                selectedDept === "all" ? "bg-white/20 text-white" : "bg-background text-foreground"
              }`}
            >
              {doctors.length}
            </span>
          </button>

          {departments.map((dept) => {
            const count = doctors.filter((d) => d.departmentId === dept.id).length;
            if (count === 0) return null;
            const active = selectedDept === dept.id;
            return (
              <button
                key={dept.id}
                type="button"
                onClick={() => setSelectedDept(dept.id)}
                className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition ${
                  active
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                <span
                  className="size-2 rounded-full"
                  style={{ backgroundColor: active ? "currentColor" : dept.color }}
                />
                <span>{isAr ? dept.nameAr : dept.name}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                    active ? "bg-white/20 text-white" : "bg-background text-foreground"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="pointer-events-none absolute top-1/2 start-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={labels.searchPlaceholder}
            className="h-10 w-full rounded-full border border-input bg-background pe-4 ps-10 text-xs outline-none transition focus:border-primary focus:ring-3 focus:ring-primary/15"
          />
        </div>
      </div>

      {/* Doctors Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-border bg-card/60 px-6 py-10 text-center text-sm text-muted-foreground">
          {labels.noMatch}
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((doc, idx) => {
            const docName = isAr ? doc.nameAr : doc.name;
            const specialty = isAr ? doc.specialtyAr : doc.specialty;
            const deptLabel = isAr ? doc.departmentNameAr : doc.departmentName;
            const initial = docName.replace(/^د\.\s*|^Dr\.\s*/i, "").trim().charAt(0) || "D";

            return (
              <article
                key={doc.id}
                style={{ animationDelay: `${Math.min(idx * 60, 300)}ms` }}
                className="animate-fade-up group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-border/70 bg-card p-5 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-xl"
              >
                <div
                  className="pointer-events-none absolute inset-x-0 top-0 h-1.5 opacity-80"
                  style={{ backgroundColor: doc.departmentColor }}
                />

                <div>
                  <div className="flex items-start gap-3.5">
                    <div
                      className="flex size-14 shrink-0 items-center justify-center rounded-2xl text-lg font-extrabold text-white shadow-sm transition group-hover:scale-105"
                      style={{ backgroundColor: doc.departmentColor }}
                    >
                      {initial}
                    </div>
                    <div className="min-w-0 flex-1">
                      <span
                        className="inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                        style={{
                          backgroundColor: `${doc.departmentColor}18`,
                          color: doc.departmentColor,
                        }}
                      >
                        {deptLabel}
                      </span>
                      <h3 className="mt-1.5 truncate text-base font-extrabold text-foreground">
                        {docName}
                      </h3>
                      <p className="truncate text-xs text-muted-foreground">{specialty}</p>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-muted/40 px-3.5 py-2.5 text-xs">
                    <div>
                      <span className="text-muted-foreground">{labels.feeLabel}: </span>
                      <span className="font-bold text-foreground tabular-nums">
                        {doc.feeFormatted}
                      </span>
                    </div>
                    {doc.room ? (
                      <span className="inline-flex items-center gap-1 text-muted-foreground">
                        <DoorOpen className="size-3.5" />
                        <span>
                          {labels.roomLabel} {doc.room}
                        </span>
                      </span>
                    ) : null}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setBookingDoctor(doc)}
                  className="mt-4 inline-flex h-10 w-full items-center justify-center gap-2 rounded-2xl bg-primary text-xs font-bold text-primary-foreground shadow-sm transition hover:bg-primary/90"
                >
                  <CalendarClock className="size-4" />
                  <span>{labels.bookNow}</span>
                </button>
              </article>
            );
          })}
        </div>
      )}

      {/* Quick Booking Modal */}
      {bookingDoctor ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-sm"
          onClick={() => setBookingDoctor(null)}
        >
          <div
            className="animate-fade-up w-full max-w-lg rounded-3xl border border-border bg-card p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-border/60 pb-4">
              <div>
                <h3 className="text-lg font-extrabold text-foreground">{labels.modalTitle}</h3>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {isAr ? bookingDoctor.nameAr : bookingDoctor.name} ·{" "}
                  {isAr ? bookingDoctor.specialtyAr : bookingDoctor.specialty} ({bookingDoctor.feeFormatted})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBookingDoctor(null)}
                aria-label={labels.cancel}
                className="flex size-8 items-center justify-center rounded-full border border-border text-muted-foreground transition hover:bg-muted hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            </div>

            <form action={bookPatientAppointment} className="mt-5 space-y-4">
              <input type="hidden" name="locale" value={locale} />
              <input type="hidden" name="doctorId" value={bookingDoctor.id} />

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block space-y-1.5">
                  <span className="block text-xs font-semibold text-muted-foreground">
                    {labels.when}
                  </span>
                  <input
                    type="datetime-local"
                    name="scheduledAt"
                    required
                    dir="ltr"
                    defaultValue={defaultWhen}
                    className="h-10 w-full rounded-xl border border-input bg-background px-3 text-sm outline-none transition focus:border-primary focus:ring-3 focus:ring-primary/15"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="block text-xs font-semibold text-muted-foreground">
                    {labels.type}
                  </span>
                  <select
                    name="type"
                    defaultValue="CONSULTATION"
                    className="h-10 w-full rounded-xl border border-input bg-background px-3 text-sm outline-none transition focus:border-primary focus:ring-3 focus:ring-primary/15"
                  >
                    <option value="CONSULTATION">{labels.types.CONSULTATION}</option>
                    <option value="FOLLOW_UP">{labels.types.FOLLOW_UP}</option>
                    <option value="PROCEDURE">{labels.types.PROCEDURE}</option>
                    <option value="TELEMEDICINE">{labels.types.TELEMEDICINE}</option>
                  </select>
                </label>
              </div>

              <label className="block space-y-1.5">
                <span className="block text-xs font-semibold text-muted-foreground">
                  {labels.reason}
                </span>
                <input
                  type="text"
                  name="reason"
                  maxLength={300}
                  placeholder={labels.reasonPlaceholder}
                  className="h-10 w-full rounded-xl border border-input bg-background px-3 text-sm outline-none transition focus:border-primary focus:ring-3 focus:ring-primary/15"
                />
              </label>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setBookingDoctor(null)}
                  className="h-10 rounded-xl border border-border px-4 text-xs font-semibold text-muted-foreground transition hover:bg-muted hover:text-foreground"
                >
                  {labels.cancel}
                </button>
                <SubmitButton className="h-10 rounded-xl px-5 text-xs">
                  {labels.confirmBooking}
                </SubmitButton>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
