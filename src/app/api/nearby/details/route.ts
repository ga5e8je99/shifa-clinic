import { NextResponse, type NextRequest } from "next/server";
import { auth } from "@/lib/auth";

export interface FacilityDetails {
  name: string | null;
  altName: string | null;
  fullAddress: string | null;
  phone: string | null;
  openingHours: string | null;
  website: string | null;
  email: string | null;
  speciality: string | null;
  operator: string | null;
  emergency: string | null;
  wheelchair: string | null;
  beds: string | null;
  description: string | null;
  lat: number | null;
  lng: number | null;
}

const USER_AGENT = "ShifaClinicPortal/1.0 (+https://shifa.local)";
const CACHE_TTL_MS = 10 * 60 * 1000;
const detailsCache = new Map<string, { expiresAt: number; data: FacilityDetails }>();

const SPECIALITY_AR: Record<string, string> = {
  general: "طب عام",
  internal: "باطنة",
  cardiology: "القلب والأوعية الدموية",
  pediatrics: "الأطفال",
  paediatrics: "الأطفال",
  gynaecology: "النساء والتوليد",
  gynecology: "النساء والتوليد",
  obstetrics: "النساء والتوليد",
  orthopaedics: "العظام والمفاصل",
  orthopedics: "العظام والمفاصل",
  dermatology: "الجلدية",
  ophthalmology: "العيون",
  ent: "الأنف والأذن والحنجرة",
  otolaryngology: "الأنف والأذن والحنجرة",
  dentistry: "الأسنان",
  dental: "الأسنان",
  neurology: "المخ والأعصاب",
  pulmonology: "الصدر والجهاز التنفسي",
  psychiatry: "الطب النفسي",
  urology: "المسالك البولية",
  surgery: "الجراحة العامة",
  oncology: "الأورام",
  radiology: "الأشعة",
  pathology: "التحاليل الطبية والباثولوجي",
  emergency: "الطوارئ",
  physiotherapy: "العلاج الطبيعي",
};

function formatSpeciality(raw: string | undefined, lang: string): string | null {
  if (!raw) return null;
  const parts = raw
    .split(/[;,]/)
    .map((s) => s.trim())
    .filter(Boolean);
  if (parts.length === 0) return null;
  if (lang === "ar") {
    return parts.map((p) => SPECIALITY_AR[p.toLowerCase()] ?? p).join("، ");
  }
  return parts.map((p) => p.charAt(0).toUpperCase() + p.slice(1)).join(", ");
}

function formatOpeningHours(raw: string | undefined, lang: string): string | null {
  if (!raw) return null;
  if (raw.trim() === "24/7") {
    return lang === "ar" ? "مفتوح على مدار 24 ساعة طوال الأسبوع (24/7)" : "Open 24 hours, 7 days a week (24/7)";
  }
  return raw.trim();
}

async function fetchJsonSafe<T>(url: string): Promise<T | null> {
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
      signal: AbortSignal.timeout(6500),
      cache: "no-store",
    });
    if (!res.ok) return null;
    const ct = res.headers.get("content-type") ?? "";
    if (!ct.includes("json")) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const sp = req.nextUrl.searchParams;
  const osmType = sp.get("osmType");
  const osmId = sp.get("osmId");
  const lat = sp.get("lat") !== null ? Number(sp.get("lat")) : NaN;
  const lng = sp.get("lng") !== null ? Number(sp.get("lng")) : NaN;
  const lang = sp.get("lang") === "en" ? "en" : "ar";

  const validType = osmType === "node" || osmType === "way" || osmType === "relation";
  const validId = osmId && /^\d+$/.test(osmId);
  const validCoords = Number.isFinite(lat) && Number.isFinite(lng);

  const cacheKey = `${osmType ?? "x"}/${osmId ?? "0"}|${validCoords ? `${lat.toFixed(4)},${lng.toFixed(4)}` : ""}|${lang}`;
  const hit = detailsCache.get(cacheKey);
  if (hit && Date.now() < hit.expiresAt) {
    return NextResponse.json(hit.data);
  }

  const [osmData, revData] = await Promise.all([
    validType && validId
      ? fetchJsonSafe<{ elements?: { tags?: Record<string, string | undefined> }[] }>(
          `https://api.openstreetmap.org/api/0.6/${osmType}/${osmId}.json`,
        )
      : Promise.resolve(null),
    validCoords
      ? fetchJsonSafe<{ display_name?: string }>(
          `https://nominatim.openstreetmap.org/reverse?lat=${lat.toFixed(6)}&lon=${lng.toFixed(6)}&format=jsonv2&accept-language=${lang === "en" ? "en" : "ar,en"}`,
        )
      : Promise.resolve(null),
  ]);

  const tags = osmData?.elements?.[0]?.tags ?? {};

  const addrFromTags =
    tags["addr:full"] ||
    [
      tags["addr:housenumber"],
      tags["addr:street"],
      tags["addr:suburb"] ?? tags["addr:neighbourhood"] ?? tags["addr:district"],
      tags["addr:city"],
      tags["addr:state"],
    ]
      .filter(Boolean)
      .join("، ") ||
    null;

  const fullAddress = addrFromTags || revData?.display_name || null;

  const phone =
    tags.phone ||
    tags["contact:phone"] ||
    tags.mobile ||
    tags["contact:mobile"] ||
    tags["phone:mobile"] ||
    null;

  const rawWebsite =
    tags.website ||
    tags["contact:website"] ||
    tags.url ||
    tags["contact:facebook"] ||
    tags.facebook ||
    null;

  const website =
    rawWebsite && /^https?:\/\//i.test(rawWebsite)
      ? rawWebsite
      : rawWebsite
        ? `https://${rawWebsite}`
        : null;

  const primaryName =
    lang === "ar"
      ? tags["name:ar"] || tags.name || tags["name:en"] || null
      : tags["name:en"] || tags.name || tags["name:ar"] || null;

  const altName =
    lang === "ar"
      ? tags["name:en"] && tags["name:en"] !== primaryName
        ? tags["name:en"]
        : null
      : tags["name:ar"] && tags["name:ar"] !== primaryName
        ? tags["name:ar"]
        : null;

  const data: FacilityDetails = {
    name: primaryName,
    altName,
    fullAddress,
    phone,
    openingHours: formatOpeningHours(tags.opening_hours, lang),
    website,
    email: tags.email || tags["contact:email"] || null,
    speciality: formatSpeciality(tags["healthcare:speciality"] || tags.speciality, lang),
    operator: tags["operator:ar"] || tags.operator || null,
    emergency: tags.emergency || null,
    wheelchair: tags.wheelchair || null,
    beds: tags.beds || null,
    description: tags["description:ar"] || tags.description || tags.note || null,
    lat: validCoords ? lat : null,
    lng: validCoords ? lng : null,
  };

  if (detailsCache.size >= 200) {
    const first = detailsCache.keys().next().value;
    if (first) detailsCache.delete(first);
  }
  detailsCache.set(cacheKey, { expiresAt: Date.now() + CACHE_TTL_MS, data });

  return NextResponse.json(data);
}
