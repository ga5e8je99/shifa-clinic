import { MapPin } from "lucide-react";
import type { NearbyFilter } from "@/app/api/nearby/route";
import { isLocale, type Locale } from "@/lib/locale";
import { requirePatient } from "@/lib/session";
import { NearbyFinder } from "@/components/portal/nearby-finder";

export const dynamic = "force-dynamic";

export default async function PortalNearbyPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ category?: string; q?: string; auto?: string }>;
}) {
  const { locale } = await params;
  const { category, q, auto } = await searchParams;
  const l: Locale = isLocale(locale) ? locale : "ar";
  const isAr = l === "ar";
  await requirePatient(l);

  const initialCategory: NearbyFilter =
    category === "clinic" ||
    category === "hospital" ||
    category === "pharmacy" ||
    category === "lab"
      ? category
      : "all";

  return (
    <div>
      {/* Photographic Banner */}
      <section className="relative overflow-hidden border-b border-border/60">
        <img
          src="/images/portal/service-hospital.jpg"
          alt=""
          className="absolute inset-0 h-full w-full object-cover opacity-20"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-background/80 via-background/85 to-background" />
        <div className="relative mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="animate-fade-up inline-flex items-center gap-2 rounded-full bg-primary/10 px-3.5 py-1 text-xs font-semibold text-primary">
            <MapPin className="size-3.5" />
            <span>{isAr ? "دليل المرافق الطبية بالمحافظات" : "Governorate Healthcare Directory"}</span>
          </div>
          <h1 className="animate-fade-up-1 mt-3 text-2xl font-extrabold tracking-tight sm:text-4xl">
            {isAr
              ? "المستشفيات والعيادات ومعامل التحاليل والصيدليات على مستوى المحافظة"
              : "Hospitals, Clinics, Labs & Pharmacies Across Your Governorate"}
          </h1>
          <p className="animate-fade-up-2 mt-2 max-w-2xl text-sm text-muted-foreground sm:text-base">
            {isAr
              ? "اضغط على «محافظتي الحالية» أو ابحث عن أي محافظة أخرى، ثم اضغط على أي بطاقة لعرض العنوان واللوكيشن والمواعيد ورقم الحجز."
              : "Tap 'My Governorate' or search any other governorate, then click any card to view address, location, working hours, and booking phone."}
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <NearbyFinder
          locale={l}
          initialCategory={initialCategory}
          initialQuery={q ?? ""}
          autoDetect={auto === "1"}
        />
      </div>
    </div>
  );
}
