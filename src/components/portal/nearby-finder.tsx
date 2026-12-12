"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Accessibility,
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BedDouble,
  Building,
  Building2,
  Check,
  Clock,
  Copy,
  ExternalLink,
  FlaskConical,
  Globe,
  Loader2,
  LocateFixed,
  Mail,
  MapPin,
  Navigation,
  Phone,
  Pill,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Stethoscope,
  X,
} from "lucide-react";
import type { NearbyCategory, NearbyFilter, NearbyPayload, NearbyPlace } from "@/app/api/nearby/route";
import type { FacilityDetails } from "@/app/api/nearby/details/route";

const GOVERNORATE_SUGGESTIONS_AR = [
  "محافظة القاهرة",
  "محافظة الجيزة",
  "محافظة الإسكندرية",
  "محافظة القليوبية",
  "محافظة الشرقية",
  "محافظة الدقهلية",
  "محافظة الغربية",
  "محافظة المنوفية",
  "محافظة البحيرة",
  "محافظة كفر الشيخ",
  "محافظة دمياط",
  "محافظة بورسعيد",
  "محافظة الإسماعيلية",
  "محافظة السويس",
  "محافظة الفيوم",
  "محافظة بني سويف",
  "محافظة المنيا",
  "محافظة أسيوط",
  "محافظة سوهاج",
  "محافظة قنا",
  "محافظة الأقصر",
  "محافظة أسوان",
  "محافظة البحر الأحمر",
  "محافظة مطروح",
  "محافظة الوادي الجديد",
  "محافظة شمال سيناء",
  "محافظة جنوب سيناء",
  "الرياض",
  "جدة",
  "الدمام",
  "دبي",
  "عمّان",
];

const GOVERNORATE_SUGGESTIONS_EN = [
  "Cairo Governorate, Egypt",
  "Giza Governorate, Egypt",
  "Alexandria Governorate, Egypt",
  "Qalyubia Governorate, Egypt",
  "Sharqia Governorate, Egypt",
  "Dakahlia Governorate, Egypt",
  "Gharbia Governorate, Egypt",
  "Monufia Governorate, Egypt",
  "Beheira Governorate, Egypt",
  "Port Said, Egypt",
  "Ismailia, Egypt",
  "Suez, Egypt",
  "Faiyum, Egypt",
  "Minya, Egypt",
  "Asyut, Egypt",
  "Sohag, Egypt",
  "Luxor, Egypt",
  "Aswan, Egypt",
  "Riyadh, Saudi Arabia",
  "Jeddah, Saudi Arabia",
  "Dubai, UAE",
];

const CATEGORY_META: Record<
  NearbyCategory,
  {
    icon: typeof Stethoscope;
    ar: string;
    en: string;
    badge: string;
    bar: string;
  }
> = {
  hospital: {
    icon: Building2,
    ar: "مستشفى",
    en: "Hospital",
    badge: "bg-rose-500/10 text-rose-700 dark:text-rose-400",
    bar: "bg-rose-500",
  },
  clinic: {
    icon: Stethoscope,
    ar: "عيادة",
    en: "Clinic",
    badge: "bg-sky-500/10 text-sky-700 dark:text-sky-400",
    bar: "bg-sky-500",
  },
  lab: {
    icon: FlaskConical,
    ar: "معمل تحاليل",
    en: "Lab Center",
    badge: "bg-violet-500/10 text-violet-700 dark:text-violet-400",
    bar: "bg-violet-500",
  },
  pharmacy: {
    icon: Pill,
    ar: "صيدلية",
    en: "Pharmacy",
    badge: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
    bar: "bg-emerald-500",
  },
};

const PAGE_SIZE = 24;

export function NearbyFinder({
  locale,
  initialCategory = "all",
  initialQuery = "",
  autoDetect = false,
}: {
  locale: "ar" | "en";
  initialCategory?: NearbyFilter;
  initialQuery?: string;
  autoDetect?: boolean;
  compact?: boolean;
}) {
  const isAr = locale === "ar";
  const Arrow = isAr ? ArrowLeft : ArrowRight;

  const [category, setCategory] = useState<NearbyFilter>(initialCategory);
  const [query, setQuery] = useState(initialQuery);
  const [governorate, setGovernorate] = useState<string>("");
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [places, setPlaces] = useState<NearbyPlace[]>([]);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [loading, setLoading] = useState(false);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);

  // Filter panel state
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [nameFilter, setNameFilter] = useState("");
  const [sortBy, setSortBy] = useState<"default" | "name">("default");
  const [onlyWithAddress, setOnlyWithAddress] = useState(false);

  // Selected facility details modal
  const [activePlace, setActivePlace] = useState<NearbyPlace | null>(null);
  const [details, setDetails] = useState<FacilityDetails | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [copiedAddr, setCopiedAddr] = useState(false);

  const activeFilterCount =
    (nameFilter.trim() ? 1 : 0) + (sortBy !== "default" ? 1 : 0) + (onlyWithAddress ? 1 : 0);

  const resetFilters = () => {
    setNameFilter("");
    setSortBy("default");
    setOnlyWithAddress(false);
  };

  const runSearch = useCallback(
    async (opts: { lat?: number; lng?: number; q?: string; cat?: NearbyFilter }) => {
      const targetCat = opts.cat ?? category;
      const params = new URLSearchParams({
        category: targetCat,
        lang: locale,
      });

      if (opts.q?.trim()) {
        params.set("q", opts.q.trim());
        if (userCoords) {
          params.set("lat", String(userCoords.lat));
          params.set("lng", String(userCoords.lng));
        }
      } else if (opts.lat !== undefined && opts.lng !== undefined) {
        params.set("lat", String(opts.lat));
        params.set("lng", String(opts.lng));
      } else if (governorate) {
        params.set("q", governorate);
        if (userCoords) {
          params.set("lat", String(userCoords.lat));
          params.set("lng", String(userCoords.lng));
        }
      } else {
        return;
      }

      setLoading(true);
      setError(null);
      setHasSearched(true);
      setVisibleCount(PAGE_SIZE);

      try {
        const res = await fetch(`/api/nearby?${params.toString()}`);
        const data = (await res.json()) as NearbyPayload & { error?: string };
        if (!res.ok) {
          if (data.error === "location_not_found") {
            setError(
              isAr
                ? "لم نتمكن من العثور على هذه المحافظة، جرّب كتابة اسم المحافظة بوضوح (مثال: محافظة القاهرة أو الإسكندرية)."
                : "Could not find that governorate. Try a clearer governorate name (e.g. Cairo, Alexandria).",
            );
          } else {
            setError(
              isAr
                ? "تعذر جلب البيانات حالياً، يرجى المحاولة مرة أخرى بعد لحظات."
                : "Could not fetch facilities right now. Please try again shortly.",
            );
          }
          setPlaces([]);
          return;
        }
        setGovernorate(data.governorate ?? "");
        if (!opts.q?.trim() && data.governorate) {
          setQuery(data.governorate);
        }
        setPlaces(data.places ?? []);
      } catch {
        setError(
          isAr
            ? "حدث خطأ في الاتصال، يرجى المحاولة مرة أخرى."
            : "Connection error. Please try again.",
        );
      } finally {
        setLoading(false);
      }
    },
    [category, locale, governorate, userCoords, isAr],
  );

  // Auto-run when initial query or autoDetect is passed from Navbar
  useEffect(() => {
    if (initialQuery.trim()) {
      setQuery(initialQuery);
      setCategory(initialCategory);
      void runSearch({ q: initialQuery, cat: initialCategory });
    } else if (autoDetect) {
      handleDetectGovernorate();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialQuery, initialCategory, autoDetect]);

  // Load full OSM details when a card is clicked
  const openPlaceDetails = useCallback(
    async (place: NearbyPlace) => {
      setActivePlace(place);
      setDetails(null);
      setCopiedAddr(false);
      setDetailsLoading(true);
      try {
        const params = new URLSearchParams({
          lat: String(place.lat),
          lng: String(place.lng),
          lang: locale,
        });
        if (place.osmType && place.osmId) {
          params.set("osmType", place.osmType);
          params.set("osmId", String(place.osmId));
        }
        const res = await fetch(`/api/nearby/details?${params.toString()}`);
        if (res.ok) {
          const data = (await res.json()) as FacilityDetails;
          setDetails(data);
        }
      } catch {
        // Keep base place info
      } finally {
        setDetailsLoading(false);
      }
    },
    [locale],
  );

  // Close modal on Escape
  useEffect(() => {
    if (!activePlace) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActivePlace(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activePlace]);

  const handleDetectGovernorate = () => {
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      setError(
        isAr
          ? "المتصفح لا يدعم تحديد الموقع تلقائياً. اكتب اسم محافظتك في خانة البحث."
          : "Geolocation is not supported in your browser. Enter your governorate in the search box.",
      );
      return;
    }

    setLocating(true);
    setError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setUserCoords(coords);
        void runSearch({ lat: coords.lat, lng: coords.lng });
      },
      () => {
        setLocating(false);
        setError(
          isAr
            ? "لم يتم السماح بالوصول للموقع. يمكنك كتابة اسم محافظتك مباشرة في البحث."
            : "Location permission was denied. Type your governorate directly in the search bar.",
        );
      },
      { enableHighAccuracy: false, timeout: 10000 },
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) {
      handleDetectGovernorate();
      return;
    }
    void runSearch({ q: trimmed });
  };

  const handleCategoryChange = (next: NearbyFilter) => {
    setCategory(next);
    setVisibleCount(PAGE_SIZE);
    if (governorate) {
      void runSearch({ q: governorate, cat: next });
    } else if (query.trim()) {
      void runSearch({ q: query, cat: next });
    }
  };

  const filteredPlaces = useMemo(() => {
    const kw = nameFilter.trim().toLowerCase();
    const list = places.filter((p) => {
      if (onlyWithAddress && !p.address) return false;
      if (kw) {
        const hay = `${p.name} ${p.address ?? ""} ${p.district ?? ""} ${p.city ?? ""}`.toLowerCase();
        if (!hay.includes(kw)) return false;
      }
      return true;
    });
    if (sortBy === "name") {
      return [...list].sort((a, b) => a.name.localeCompare(b.name, isAr ? "ar" : "en"));
    }
    return list;
  }, [places, nameFilter, onlyWithAddress, sortBy, isAr]);

  const counts = useMemo(() => {
    const c = { all: filteredPlaces.length, hospital: 0, clinic: 0, lab: 0, pharmacy: 0 };
    for (const p of filteredPlaces) c[p.category]++;
    return c;
  }, [filteredPlaces]);

  const tabs: { key: NearbyFilter; ar: string; en: string; icon: typeof MapPin }[] = [
    { key: "all", ar: "الكل", en: "All", icon: MapPin },
    { key: "hospital", ar: "المستشفيات", en: "Hospitals", icon: Building2 },
    { key: "clinic", ar: "العيادات", en: "Clinics", icon: Stethoscope },
    { key: "lab", ar: "معامل التحاليل", en: "Labs", icon: FlaskConical },
    { key: "pharmacy", ar: "الصيدليات", en: "Pharmacies", icon: Pill },
  ];

  const shownPlaces = filteredPlaces.slice(0, visibleCount);
  const hasMore = filteredPlaces.length > visibleCount;
  const datalistId = "shifa-governorates-list";

  const modalAddress = details?.fullAddress || activePlace?.address || activePlace?.city || null;
  const modalPhone = details?.phone || activePlace?.phone || null;
  const modalHours = details?.openingHours || activePlace?.openingHours || null;
  const modalWebsite = details?.website || activePlace?.website || null;

  return (
    <div className="space-y-6">
      {/* Search Controls Card */}
      <div className="rounded-3xl border border-border/70 bg-card p-5 shadow-sm sm:p-6">
        <form onSubmit={handleSubmit} className="flex flex-col gap-3 md:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 start-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              list={datalistId}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                isAr
                  ? "ابحث باسم المحافظة (مثال: محافظة القاهرة، الإسكندرية، الجيزة، الشرقية...)"
                  : "Search by governorate (e.g. Cairo, Alexandria, Giza, Riyadh...)"
              }
              className="h-12 w-full rounded-2xl border border-input bg-background pe-4 ps-10 text-sm outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/15"
            />
            <datalist id={datalistId}>
              {(isAr ? GOVERNORATE_SUGGESTIONS_AR : GOVERNORATE_SUGGESTIONS_EN).map((g) => (
                <option key={g} value={g} />
              ))}
            </datalist>
          </div>

          <div className="flex flex-wrap gap-2 sm:flex-nowrap">
            <button
              type="button"
              onClick={() => setFiltersOpen((v) => !v)}
              className={`inline-flex h-12 items-center justify-center gap-2 rounded-2xl border px-4 text-sm font-semibold transition ${
                filtersOpen || activeFilterCount > 0
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-input bg-background text-foreground hover:bg-muted"
              }`}
            >
              <SlidersHorizontal className="size-4" />
              <span>{isAr ? "فلتر" : "Filter"}</span>
              {activeFilterCount > 0 ? (
                <span className="flex size-5 items-center justify-center rounded-full bg-primary text-[11px] font-bold text-primary-foreground">
                  {activeFilterCount}
                </span>
              ) : null}
            </button>

            <button
              type="button"
              onClick={handleDetectGovernorate}
              disabled={locating || loading}
              className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl border border-primary/30 bg-primary/10 px-4 text-sm font-semibold text-primary transition hover:bg-primary/15 disabled:opacity-60"
            >
              {locating ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <LocateFixed className="size-4" />
              )}
              <span>{isAr ? "محافظتي الحالية" : "My Governorate"}</span>
            </button>

            <button
              type="submit"
              disabled={loading}
              className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-primary px-6 text-sm font-semibold text-primary-foreground shadow-sm transition hover:bg-primary/90 disabled:opacity-60"
            >
              {loading ? <Loader2 className="size-4 animate-spin" /> : <Search className="size-4" />}
              <span>{isAr ? "بحث" : "Search"}</span>
            </button>
          </div>
        </form>

        {/* Collapsible Filter Panel */}
        {filtersOpen ? (
          <div className="animate-fade-up mt-4 grid gap-3 rounded-2xl border border-border/70 bg-muted/30 p-4 sm:grid-cols-3">
            <label className="block space-y-1">
              <span className="block text-[11px] font-semibold text-muted-foreground">
                {isAr ? "تصفية بالاسم أو الحي" : "Filter by name or district"}
              </span>
              <input
                type="text"
                value={nameFilter}
                onChange={(e) => setNameFilter(e.target.value)}
                placeholder={isAr ? "اكتب اسم مستشفى، عيادة، معمل أو حي..." : "Type facility or district name..."}
                className="h-9 w-full rounded-xl border border-input bg-background px-3 text-xs outline-none focus:border-primary"
              />
            </label>

            <label className="block space-y-1">
              <span className="block text-[11px] font-semibold text-muted-foreground">
                {isAr ? "الترتيب حسب" : "Sort by"}
              </span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value === "name" ? "name" : "default")}
                className="h-9 w-full rounded-xl border border-input bg-background px-3 text-xs outline-none focus:border-primary"
              >
                <option value="default">
                  {userCoords
                    ? isAr
                      ? "الأقرب لموقعك"
                      : "Nearest to you"
                    : isAr
                      ? "الأكثر صلة بالمحافظة"
                      : "Default (by area)"}
                </option>
                <option value="name">{isAr ? "الاسم (أ - ي)" : "Name (A - Z)"}</option>
              </select>
            </label>

            <div className="flex flex-col justify-between gap-2">
              <label className="mt-4 flex cursor-pointer items-center gap-2 text-xs font-medium text-foreground">
                <input
                  type="checkbox"
                  checked={onlyWithAddress}
                  onChange={(e) => setOnlyWithAddress(e.target.checked)}
                  className="size-4 rounded border-input accent-primary"
                />
                <span>{isAr ? "بعنوان مفصّل فقط" : "With detailed address only"}</span>
              </label>
              {activeFilterCount > 0 ? (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1 self-start text-xs font-semibold text-destructive hover:underline"
                >
                  <RotateCcw className="size-3" />
                  <span>{isAr ? "إعادة تعيين الفلتر" : "Reset filters"}</span>
                </button>
              ) : null}
            </div>
          </div>
        ) : null}

        {/* Category Filter Tabs */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-4">
          <div className="flex flex-wrap gap-2">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const active = category === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => handleCategoryChange(tab.key)}
                  className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition ${
                    active
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground"
                  }`}
                >
                  <Icon className="size-3.5" />
                  <span>{isAr ? tab.ar : tab.en}</span>
                  {hasSearched && (tab.key === "all" || category === "all") ? (
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                        active ? "bg-white/20 text-white" : "bg-background text-foreground"
                      }`}
                    >
                      {counts[tab.key]}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>

          {hasSearched && governorate && !loading ? (
            <div className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3.5 py-1.5 text-xs font-semibold text-primary">
              <MapPin className="size-3.5" />
              <span>
                {isAr
                  ? `المحافظة: ${governorate} (${filteredPlaces.length} نتيجة)`
                  : `Governorate: ${governorate} (${filteredPlaces.length} results)`}
              </span>
            </div>
          ) : null}
        </div>
      </div>

      {error ? (
        <div className="rounded-2xl border border-destructive/20 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {error}
        </div>
      ) : null}

      {/* Full-Width Cards Grid */}
      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div
              key={n}
              className="h-44 animate-pulse rounded-3xl border border-border/60 bg-muted/50"
            />
          ))}
        </div>
      ) : !hasSearched ? (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-border bg-card/70 px-6 py-14 text-center">
          <div className="flex size-16 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <LocateFixed className="size-8" />
          </div>
          <h3 className="mt-4 text-lg font-extrabold">
            {isAr
              ? "استعرض كل المرافق الطبية في محافظتك أو أي محافظة أخرى"
              : "Browse all medical facilities in your governorate or any other"}
          </h3>
          <p className="mt-1.5 max-w-md text-sm text-muted-foreground">
            {isAr
              ? "اضغط على «محافظتي الحالية» للتحديد التلقائي، أو اكتب اسم أي محافظة لعرض المستشفيات والعيادات ومعامل التحاليل والصيدليات."
              : "Tap 'My Governorate' to detect automatically, or enter any governorate name to browse hospitals, clinics, labs, and pharmacies."}
          </p>
          <button
            type="button"
            onClick={handleDetectGovernorate}
            className="mt-5 inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground shadow-sm transition hover:bg-primary/90"
          >
            <LocateFixed className="size-4" />
            <span>{isAr ? "عرض المرافق في محافظتي الآن" : "Show facilities in my governorate"}</span>
          </button>
        </div>
      ) : filteredPlaces.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-border bg-card/70 px-6 py-12 text-center">
          <p className="text-sm font-semibold text-foreground">
            {isAr
              ? "لم يتم العثور على مرافق طبية مطابقة"
              : "No matching medical facilities found"}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {activeFilterCount > 0
              ? isAr
                ? "جرّب تعديل أو إعادة تعيين خيارات الفلتر."
                : "Try adjusting or resetting your filter options."
              : isAr
                ? "جرّب اختيار «الكل» أو البحث باسم محافظة أخرى."
                : "Try selecting 'All' or searching another governorate."}
          </p>
          {activeFilterCount > 0 ? (
            <button
              type="button"
              onClick={resetFilters}
              className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-4 py-2 text-xs font-semibold text-primary hover:bg-primary hover:text-primary-foreground"
            >
              <RotateCcw className="size-3.5" />
              <span>{isAr ? "إعادة تعيين الفلتر" : "Reset filters"}</span>
            </button>
          ) : null}
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {shownPlaces.map((place, idx) => {
              const meta = CATEGORY_META[place.category];
              const Icon = meta.icon;

              return (
                <button
                  key={place.id}
                  type="button"
                  onClick={() => void openPlaceDetails(place)}
                  style={{ animationDelay: `${Math.min((idx % PAGE_SIZE) * 30, 260)}ms` }}
                  className="animate-fade-up group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-border/70 bg-card p-5 text-start shadow-sm transition duration-300 hover:-translate-y-1 hover:border-primary/50 hover:shadow-xl"
                >
                  <div className={`pointer-events-none absolute inset-x-0 top-0 h-1 ${meta.bar}`} />

                  <div>
                    <div className="flex items-start gap-3">
                      <span
                        className={`flex size-11 shrink-0 items-center justify-center rounded-2xl transition group-hover:scale-105 ${meta.badge}`}
                      >
                        <Icon className="size-5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${meta.badge}`}
                          >
                            {isAr ? meta.ar : meta.en}
                          </span>
                          {place.distanceKm !== null ? (
                            <span className="text-[11px] font-medium text-muted-foreground tabular-nums">
                              {place.distanceKm} {isAr ? "كم" : "km"}
                            </span>
                          ) : null}
                        </div>
                        <h3 className="mt-1.5 line-clamp-2 text-sm font-extrabold leading-snug text-foreground group-hover:text-primary">
                          {place.name}
                        </h3>
                      </div>
                    </div>

                    <p className="mt-3 flex items-start gap-1.5 text-xs text-muted-foreground">
                      <MapPin className="mt-0.5 size-3.5 shrink-0 text-primary/70" />
                      <span className="line-clamp-2">
                        {place.address || place.district || place.city || governorate}
                      </span>
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-border/50 pt-3 text-xs font-bold text-primary">
                    <span>
                      {isAr ? "عرض العنوان والمواعيد والتفاصيل" : "View address, hours & details"}
                    </span>
                    <Arrow className="size-3.5 transition group-hover:-translate-x-0.5 rtl:group-hover:-translate-x-1 ltr:group-hover:translate-x-1" />
                  </div>
                </button>
              );
            })}
          </div>

          {hasMore ? (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                className="inline-flex h-11 items-center gap-2 rounded-full border border-border bg-card px-6 text-xs font-bold text-foreground shadow-sm transition hover:border-primary/40 hover:text-primary"
              >
                <span>
                  {isAr
                    ? `عرض المزيد (${filteredPlaces.length - visibleCount} متبقية)`
                    : `Load more (${filteredPlaces.length - visibleCount} remaining)`}
                </span>
              </button>
            </div>
          ) : null}
        </>
      )}

      {/* FULL FACILITY DETAILS MODAL */}
      {activePlace ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
          onClick={() => setActivePlace(null)}
        >
          <div
            className="animate-fade-up max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-border bg-card shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Top Color Banner */}
            <div className={`h-2 w-full ${CATEGORY_META[activePlace.category].bar}`} />

            <div className="p-6">
              {/* Header */}
              <div className="flex items-start justify-between gap-3 border-b border-border/60 pb-4">
                <div className="flex items-start gap-3">
                  {(() => {
                    const meta = CATEGORY_META[activePlace.category];
                    const Icon = meta.icon;
                    return (
                      <span
                        className={`flex size-12 shrink-0 items-center justify-center rounded-2xl ${meta.badge}`}
                      >
                        <Icon className="size-6" />
                      </span>
                    );
                  })()}
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${CATEGORY_META[activePlace.category].badge}`}
                      >
                        {isAr
                          ? CATEGORY_META[activePlace.category].ar
                          : CATEGORY_META[activePlace.category].en}
                      </span>
                      {details?.emergency === "yes" ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 px-2.5 py-0.5 text-[11px] font-bold text-rose-600">
                          <AlertCircle className="size-3" />
                          {isAr ? "قسم طوارئ" : "Emergency"}
                        </span>
                      ) : null}
                      {activePlace.distanceKm !== null ? (
                        <span className="text-xs font-medium text-muted-foreground tabular-nums">
                          {activePlace.distanceKm} {isAr ? "كم" : "km"}
                        </span>
                      ) : null}
                    </div>
                    <h3 className="mt-1.5 text-lg font-extrabold leading-snug text-foreground">
                      {details?.name || activePlace.name}
                    </h3>
                    {details?.altName ? (
                      <p className="mt-0.5 text-xs text-muted-foreground" dir="ltr">
                        {details.altName}
                      </p>
                    ) : null}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setActivePlace(null)}
                  aria-label={isAr ? "إغلاق" : "Close"}
                  className="flex size-9 shrink-0 items-center justify-center rounded-full border border-border text-muted-foreground transition hover:bg-muted hover:text-foreground"
                >
                  <X className="size-4" />
                </button>
              </div>

              {/* Body */}
              {detailsLoading ? (
                <div className="mt-5 space-y-3">
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Loader2 className="size-4 animate-spin text-primary" />
                    <span>{isAr ? "جاري تحميل كافة تفاصيل المرفق..." : "Loading full details..."}</span>
                  </div>
                  <div className="h-20 animate-pulse rounded-2xl bg-muted/50" />
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="h-20 animate-pulse rounded-2xl bg-muted/50" />
                    <div className="h-20 animate-pulse rounded-2xl bg-muted/50" />
                  </div>
                </div>
              ) : (
                <div className="mt-5 space-y-4">
                  {/* Address & Location */}
                  <div className="rounded-2xl border border-border/60 bg-muted/25 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-foreground">
                        <MapPin className="size-4 text-primary" />
                        {isAr ? "العنوان واللوكيشن" : "Address & Location"}
                      </span>
                      {modalAddress ? (
                        <button
                          type="button"
                          onClick={() => {
                            void navigator.clipboard?.writeText(modalAddress);
                            setCopiedAddr(true);
                            setTimeout(() => setCopiedAddr(false), 2000);
                          }}
                          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-primary hover:bg-primary/10"
                        >
                          {copiedAddr ? <Check className="size-3" /> : <Copy className="size-3" />}
                          <span>{copiedAddr ? (isAr ? "تم النسخ" : "Copied") : isAr ? "نسخ العنوان" : "Copy"}</span>
                        </button>
                      ) : null}
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-foreground">
                      {modalAddress || (isAr ? "العنوان غير مسجل تفصيلياً" : "Detailed address not listed")}
                    </p>
                    <p className="mt-1.5 font-mono text-[11px] text-muted-foreground" dir="ltr">
                      GPS: {activePlace.lat.toFixed(5)}, {activePlace.lng.toFixed(5)}
                    </p>
                  </div>

                  {/* Phone & Hours */}
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="rounded-2xl border border-border/60 bg-muted/25 p-4">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-foreground">
                        <Phone className="size-4 text-emerald-600" />
                        {isAr ? "رقم الحجز والتواصل" : "Booking & Phone"}
                      </span>
                      {modalPhone ? (
                        <a
                          href={`tel:${modalPhone}`}
                          dir="ltr"
                          className="mt-2 block text-sm font-bold text-primary hover:underline"
                        >
                          {modalPhone}
                        </a>
                      ) : (
                        <div className="mt-2 space-y-1.5">
                          <p className="text-xs text-muted-foreground">
                            {isAr ? "الرقم غير مسجل في دليل الخرائط" : "Phone not listed in map directory"}
                          </p>
                          <a
                            href={`https://www.google.com/search?q=${encodeURIComponent(
                              `${activePlace.name} ${governorate} ${isAr ? "رقم تليفون حجز" : "phone booking"}`,
                            )}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                          >
                            <span>{isAr ? "ابحث عن الرقم على جوجل" : "Look up phone on Google"}</span>
                            <ExternalLink className="size-3" />
                          </a>
                        </div>
                      )}
                    </div>

                    <div className="rounded-2xl border border-border/60 bg-muted/25 p-4">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-foreground">
                        <Clock className="size-4 text-amber-600" />
                        {isAr ? "مواعيد العمل" : "Working Hours"}
                      </span>
                      <p className="mt-2 text-xs leading-relaxed text-foreground">
                        {modalHours ||
                          (isAr ? "المواعيد غير مسجلة في الدليل" : "Hours not listed in directory")}
                      </p>
                    </div>
                  </div>

                  {/* Extra Details Grid */}
                  {details?.speciality ||
                  details?.operator ||
                  details?.email ||
                  modalWebsite ||
                  details?.beds ||
                  details?.wheelchair ||
                  details?.description ? (
                    <div className="space-y-2.5 rounded-2xl border border-border/60 bg-muted/25 p-4 text-xs">
                      <p className="font-bold text-foreground">
                        {isAr ? "معلومات إضافية" : "Additional Information"}
                      </p>

                      {details?.speciality ? (
                        <div className="flex items-start gap-2">
                          <Stethoscope className="mt-0.5 size-3.5 shrink-0 text-primary" />
                          <span>
                            <strong className="text-foreground">
                              {isAr ? "التخصصات: " : "Specialties: "}
                            </strong>
                            <span className="text-muted-foreground">{details.speciality}</span>
                          </span>
                        </div>
                      ) : null}

                      {details?.operator ? (
                        <div className="flex items-start gap-2">
                          <Building className="mt-0.5 size-3.5 shrink-0 text-primary" />
                          <span>
                            <strong className="text-foreground">
                              {isAr ? "الجهة المشغّلة: " : "Operator: "}
                            </strong>
                            <span className="text-muted-foreground">{details.operator}</span>
                          </span>
                        </div>
                      ) : null}

                      {details?.beds ? (
                        <div className="flex items-start gap-2">
                          <BedDouble className="mt-0.5 size-3.5 shrink-0 text-primary" />
                          <span>
                            <strong className="text-foreground">
                              {isAr ? "عدد الأسرّة: " : "Beds: "}
                            </strong>
                            <span className="text-muted-foreground">{details.beds}</span>
                          </span>
                        </div>
                      ) : null}

                      {details?.wheelchair ? (
                        <div className="flex items-start gap-2">
                          <Accessibility className="mt-0.5 size-3.5 shrink-0 text-primary" />
                          <span>
                            <strong className="text-foreground">
                              {isAr ? "تجهيز لذوي الهمم: " : "Wheelchair access: "}
                            </strong>
                            <span className="text-muted-foreground">
                              {details.wheelchair === "yes"
                                ? isAr
                                  ? "متاح"
                                  : "Available"
                                : details.wheelchair === "limited"
                                  ? isAr
                                    ? "متاح جزئياً"
                                    : "Limited"
                                  : isAr
                                    ? "غير متاح"
                                    : "No"}
                            </span>
                          </span>
                        </div>
                      ) : null}

                      {details?.email ? (
                        <div className="flex items-center gap-2">
                          <Mail className="size-3.5 shrink-0 text-primary" />
                          <a
                            href={`mailto:${details.email}`}
                            dir="ltr"
                            className="font-medium text-primary hover:underline"
                          >
                            {details.email}
                          </a>
                        </div>
                      ) : null}

                      {modalWebsite ? (
                        <div className="flex items-center gap-2">
                          <Globe className="size-3.5 shrink-0 text-primary" />
                          <a
                            href={modalWebsite}
                            target="_blank"
                            rel="noopener noreferrer"
                            dir="ltr"
                            className="truncate font-medium text-primary hover:underline"
                          >
                            {modalWebsite}
                          </a>
                        </div>
                      ) : null}

                      {details?.description ? (
                        <p className="pt-1 leading-relaxed text-muted-foreground">
                          {details.description}
                        </p>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              )}

              {/* Action Buttons */}
              <div className="mt-6 flex flex-wrap items-center justify-end gap-2.5 border-t border-border/60 pt-4">
                {modalPhone ? (
                  <a
                    href={`tel:${modalPhone}`}
                    className="inline-flex h-10 items-center gap-2 rounded-xl bg-emerald-600 px-4 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-700"
                  >
                    <Phone className="size-4" />
                    <span>{isAr ? "اتصال للحجز" : "Call to book"}</span>
                  </a>
                ) : null}
                <a
                  href={`https://www.google.com/maps/dir/?api=1&destination=${activePlace.lat},${activePlace.lng}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-xs font-bold text-primary-foreground shadow-sm transition hover:bg-primary/90"
                >
                  <Navigation className="size-4" />
                  <span>{isAr ? "فتح اللوكيشن على خرائط جوجل" : "Open in Google Maps"}</span>
                </a>
                <button
                  type="button"
                  onClick={() => setActivePlace(null)}
                  className="h-10 rounded-xl border border-border px-4 text-xs font-semibold text-muted-foreground transition hover:bg-muted hover:text-foreground"
                >
                  {isAr ? "إغلاق" : "Close"}
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
