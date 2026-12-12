import { NextResponse, type NextRequest } from "next/server";
import { auth } from "@/lib/auth";

export type NearbyCategory = "clinic" | "hospital" | "pharmacy" | "lab";
export type NearbyFilter = "all" | NearbyCategory;
export type OsmElementType = "node" | "way" | "relation";

export interface NearbyPlace {
  id: string;
  osmType: OsmElementType | null;
  osmId: number | null;
  name: string;
  category: NearbyCategory;
  lat: number;
  lng: number;
  distanceKm: number | null;
  address: string | null;
  district: string | null;
  city: string | null;
  phone: string | null;
  openingHours: string | null;
  website: string | null;
}

export interface NearbyPayload {
  governorate: string;
  hasUserLocation: boolean;
  center: { lat: number; lng: number; label: string };
  places: NearbyPlace[];
}

const PHOTON_URL = "https://photon.komoot.io/api/";
const NOMINATIM_SEARCH_URL = "https://nominatim.openstreetmap.org/search";
const NOMINATIM_REVERSE_URL = "https://nominatim.openstreetmap.org/reverse";
const USER_AGENT = "ShifaClinicPortal/1.0 (+https://shifa.local)";

const CACHE_TTL_MS = 5 * 60 * 1000;
const cache = new Map<string, { expiresAt: number; payload: NearbyPayload }>();

function getCached(key: string): NearbyPayload | null {
  const hit = cache.get(key);
  if (!hit) return null;
  if (Date.now() > hit.expiresAt) {
    cache.delete(key);
    return null;
  }
  return hit.payload;
}

function setCached(key: string, payload: NearbyPayload) {
  if (cache.size >= 100) {
    const firstKey = cache.keys().next().value;
    if (firstKey) cache.delete(firstKey);
  }
  cache.set(key, { expiresAt: Date.now() + CACHE_TTL_MS, payload });
}

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

interface BBox {
  minLat: number;
  maxLat: number;
  minLng: number;
  maxLng: number;
}

function fallbackBbox(lat: number, lng: number, spanDeg = 0.28): BBox {
  return {
    minLat: lat - spanDeg,
    maxLat: lat + spanDeg,
    minLng: lng - spanDeg,
    maxLng: lng + spanDeg,
  };
}

function parseNominatimBbox(bb?: string[]): BBox | null {
  if (!bb || bb.length !== 4) return null;
  const [minLat, maxLat, minLng, maxLng] = bb.map(Number);
  if (
    !Number.isFinite(minLat) ||
    !Number.isFinite(maxLat) ||
    !Number.isFinite(minLng) ||
    !Number.isFinite(maxLng)
  ) {
    return null;
  }
  // Ensure the box is at least ~15km wide and at most ~250km wide so results stay focused on the governorate
  const latMid = (minLat + maxLat) / 2;
  const lngMid = (minLng + maxLng) / 2;
  const latHalf = Math.min(1.2, Math.max(0.08, (maxLat - minLat) / 2));
  const lngHalf = Math.min(1.2, Math.max(0.08, (maxLng - minLng) / 2));
  return {
    minLat: latMid - latHalf,
    maxLat: latMid + latHalf,
    minLng: lngMid - lngHalf,
    maxLng: lngMid + lngHalf,
  };
}

interface PhotonFeature {
  geometry?: { coordinates?: [number, number] };
  properties?: {
    osm_type?: string;
    osm_id?: number;
    osm_key?: string;
    osm_value?: string;
    name?: string;
    street?: string;
    housenumber?: string;
    district?: string;
    locality?: string;
    city?: string;
    state?: string;
    country?: string;
  };
}

async function fetchJsonSafe<T>(url: string, init?: RequestInit): Promise<T | null> {
  try {
    const res = await fetch(url, {
      ...init,
      headers: {
        "User-Agent": USER_AGENT,
        Accept: "application/json",
        ...(init?.headers ?? {}),
      },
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

interface ResolvedArea {
  governorate: string;
  lat: number;
  lng: number;
  bbox: BBox;
}

async function resolveGovernorateFromCoords(
  lat: number,
  lng: number,
  lang: string,
): Promise<ResolvedArea> {
  const url = new URL(NOMINATIM_REVERSE_URL);
  url.searchParams.set("lat", lat.toFixed(6));
  url.searchParams.set("lon", lng.toFixed(6));
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("zoom", "8");
  url.searchParams.set("accept-language", lang === "en" ? "en" : "ar,en");

  const rev = await fetchJsonSafe<{
    display_name?: string;
    boundingbox?: string[];
    address?: {
      state?: string;
      province?: string;
      governorate?: string;
      region?: string;
      city?: string;
      county?: string;
    };
  }>(url.toString(), { signal: AbortSignal.timeout(6000) });

  const govName =
    rev?.address?.state ||
    rev?.address?.governorate ||
    rev?.address?.province ||
    rev?.address?.city ||
    rev?.address?.region ||
    rev?.address?.county ||
    (lang === "ar" ? "محافظتك الحالية" : "Your Governorate");

  const bbox = parseNominatimBbox(rev?.boundingbox) ?? fallbackBbox(lat, lng);
  return { governorate: govName, lat, lng, bbox };
}

async function resolveGovernorateFromQuery(
  query: string,
  lang: string,
): Promise<ResolvedArea | null> {
  const nomUrl = new URL(NOMINATIM_SEARCH_URL);
  nomUrl.searchParams.set("q", query);
  nomUrl.searchParams.set("format", "jsonv2");
  nomUrl.searchParams.set("addressdetails", "1");
  nomUrl.searchParams.set("limit", "1");
  nomUrl.searchParams.set("accept-language", lang === "en" ? "en" : "ar,en");

  const nomRows = await fetchJsonSafe<
    {
      lat: string;
      lon: string;
      name?: string;
      display_name: string;
      boundingbox?: string[];
      address?: {
        state?: string;
        province?: string;
        governorate?: string;
        city?: string;
      };
    }[]
  >(nomUrl.toString(), { signal: AbortSignal.timeout(6500) });

  if (nomRows?.length) {
    const row = nomRows[0];
    const lat = Number(row.lat);
    const lng = Number(row.lon);
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      const gov =
        row.address?.state ||
        row.address?.governorate ||
        row.address?.province ||
        row.name ||
        row.address?.city ||
        query;
      return {
        governorate: gov,
        lat,
        lng,
        bbox: parseNominatimBbox(row.boundingbox) ?? fallbackBbox(lat, lng),
      };
    }
  }

  // Fallback to Photon
  const photonUrl = new URL(PHOTON_URL);
  photonUrl.searchParams.set("q", query);
  photonUrl.searchParams.set("limit", "1");
  const photonData = await fetchJsonSafe<{ features?: PhotonFeature[] }>(photonUrl.toString(), {
    signal: AbortSignal.timeout(6000),
  });
  const feat = photonData?.features?.[0];
  if (feat?.geometry?.coordinates && feat.properties) {
    const [lng, lat] = feat.geometry.coordinates;
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      const gov = feat.properties.state || feat.properties.name || feat.properties.city || query;
      return { governorate: gov, lat, lng, bbox: fallbackBbox(lat, lng) };
    }
  }

  return null;
}

const EXCLUDED_OSM_KEYS = new Set([
  "highway",
  "boundary",
  "place",
  "railway",
  "waterway",
  "natural",
  "landuse",
]);

function mapOsmType(raw?: string): OsmElementType | null {
  if (raw === "N") return "node";
  if (raw === "W") return "way";
  if (raw === "R") return "relation";
  return null;
}

function classifyPhoton(
  props: NonNullable<PhotonFeature["properties"]>,
  hintCategory: NearbyCategory,
): NearbyCategory | null {
  const key = (props.osm_key ?? "").toLowerCase();
  const val = (props.osm_value ?? "").toLowerCase();
  if (EXCLUDED_OSM_KEYS.has(key)) return null;

  const name = (props.name ?? "").toLowerCase();
  if (
    val === "laboratory" ||
    val === "blood_donation" ||
    /معمل|مختبر|تحاليل|لاب\b|البرج|المختبر|ألفا|laboratory|\blab\b|diagnostics/.test(name)
  ) {
    return "lab";
  }
  if (val === "pharmacy") return "pharmacy";
  if (val === "hospital") return "hospital";
  if (val === "clinic" || val === "doctors" || val === "doctor" || val === "centre") {
    return "clinic";
  }

  if (key === "amenity" || key === "healthcare") return hintCategory;
  if (
    hintCategory === "lab" &&
    (key === "building" || key === "office" || key === "shop") &&
    /معمل|مختبر|تحاليل|lab|diagnostic/.test(name)
  ) {
    return "lab";
  }
  return null;
}

function photonAddress(p: NonNullable<PhotonFeature["properties"]>): string | null {
  const parts = [p.housenumber, p.street, p.district ?? p.locality, p.city ?? p.state].filter(
    Boolean,
  );
  return parts.length > 0 ? parts.join("، ") : null;
}

async function searchPhotonInGovernorate(
  area: ResolvedArea,
  userCoords: { lat: number; lng: number } | null,
  category: NearbyCategory,
  lang: string,
): Promise<NearbyPlace[]> {
  const { minLat, maxLat, minLng, maxLng } = area.bbox;
  const bboxStr = `${minLng.toFixed(5)},${minLat.toFixed(5)},${maxLng.toFixed(5)},${maxLat.toFixed(5)}`;
  const refLat = userCoords?.lat ?? area.lat;
  const refLng = userCoords?.lng ?? area.lng;

  const querySpecs: { q: string; osmTags: string[] }[] = (() => {
    switch (category) {
      case "pharmacy":
        return lang === "en"
          ? [
              { q: "pharmacy", osmTags: ["amenity:pharmacy", "healthcare:pharmacy"] },
              { q: "صيدلية", osmTags: ["amenity:pharmacy", "healthcare:pharmacy"] },
            ]
          : [
              { q: "صيدلية", osmTags: ["amenity:pharmacy", "healthcare:pharmacy"] },
              { q: "pharmacy", osmTags: ["amenity:pharmacy", "healthcare:pharmacy"] },
            ];
      case "hospital":
        return lang === "en"
          ? [
              { q: "hospital", osmTags: ["amenity:hospital", "healthcare:hospital"] },
              { q: "مستشفى", osmTags: ["amenity:hospital", "healthcare:hospital"] },
            ]
          : [
              { q: "مستشفى", osmTags: ["amenity:hospital", "healthcare:hospital"] },
              { q: "hospital", osmTags: ["amenity:hospital", "healthcare:hospital"] },
            ];
      case "clinic":
        return lang === "en"
          ? [
              {
                q: "clinic",
                osmTags: ["amenity:clinic", "amenity:doctors", "healthcare:clinic", "healthcare:doctor"],
              },
              {
                q: "عيادة",
                osmTags: ["amenity:clinic", "amenity:doctors", "healthcare:clinic", "healthcare:doctor"],
              },
            ]
          : [
              {
                q: "عيادة",
                osmTags: ["amenity:clinic", "amenity:doctors", "healthcare:clinic", "healthcare:doctor"],
              },
              {
                q: "مركز طبي",
                osmTags: ["amenity:clinic", "healthcare:clinic", "healthcare:centre"],
              },
              {
                q: "clinic",
                osmTags: ["amenity:clinic", "amenity:doctors", "healthcare:clinic"],
              },
            ];
      case "lab":
        return [
          { q: "معمل", osmTags: [] },
          { q: "المختبر", osmTags: [] },
          { q: "البرج", osmTags: [] },
          { q: "laboratory", osmTags: ["healthcare:laboratory", "amenity:laboratory"] },
        ];
    }
  })();

  const runSpec = async (spec: { q: string; osmTags: string[] }) => {
    const url = new URL(PHOTON_URL);
    url.searchParams.set("q", spec.q);
    url.searchParams.set("lat", refLat.toFixed(5));
    url.searchParams.set("lon", refLng.toFixed(5));
    url.searchParams.set("bbox", bboxStr);
    url.searchParams.set("limit", "40");
    for (const tag of spec.osmTags) {
      url.searchParams.append("osm_tag", tag);
    }
    const data = await fetchJsonSafe<{ features?: PhotonFeature[] }>(url.toString(), {
      signal: AbortSignal.timeout(7000),
    });
    return data?.features ?? [];
  };

  const settled = await Promise.allSettled(querySpecs.map(runSpec));
  const features = settled.flatMap((r) => (r.status === "fulfilled" ? r.value : []));

  const results: NearbyPlace[] = [];
  for (const feat of features) {
    const coords = feat.geometry?.coordinates;
    const props = feat.properties;
    if (!coords || !props?.name) continue;
    const [pLng, pLat] = coords;
    if (!Number.isFinite(pLat) || !Number.isFinite(pLng)) continue;

    // Ensure point lies within the governorate bounding box
    if (pLat < minLat || pLat > maxLat || pLng < minLng || pLng > maxLng) continue;

    const cat = classifyPhoton(props, category);
    if (!cat || cat !== category) continue;

    const osmType = mapOsmType(props.osm_type);
    const osmId = typeof props.osm_id === "number" ? props.osm_id : null;
    const dist = userCoords ? Number(haversineKm(userCoords.lat, userCoords.lng, pLat, pLng).toFixed(2)) : null;

    results.push({
      id: `${props.osm_type ?? "N"}/${props.osm_id ?? `${pLat.toFixed(4)}_${pLng.toFixed(4)}`}`,
      osmType,
      osmId,
      name: props.name.trim(),
      category: cat,
      lat: pLat,
      lng: pLng,
      distanceKm: dist,
      address: photonAddress(props),
      district: props.district ?? props.locality ?? null,
      city: props.city ?? props.state ?? area.governorate,
      phone: null,
      openingHours: null,
      website: null,
    });
  }

  return results;
}

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const sp = req.nextUrl.searchParams;
  const lang = sp.get("lang") === "en" ? "en" : "ar";
  const rawCategory = sp.get("category") ?? "all";
  const filter: NearbyFilter =
    rawCategory === "clinic" ||
    rawCategory === "hospital" ||
    rawCategory === "pharmacy" ||
    rawCategory === "lab"
      ? rawCategory
      : "all";

  const latParam = sp.get("lat");
  const lngParam = sp.get("lng");
  const q = (sp.get("q") ?? sp.get("governorate") ?? "").trim();

  const hasCoords =
    latParam !== null &&
    lngParam !== null &&
    Number.isFinite(Number(latParam)) &&
    Number.isFinite(Number(lngParam));

  let area: ResolvedArea | null = null;
  let userCoords: { lat: number; lng: number } | null = null;

  if (q) {
    area = await resolveGovernorateFromQuery(q, lang);
    if (!area) {
      return NextResponse.json({ error: "location_not_found" }, { status: 404 });
    }
    if (hasCoords) {
      userCoords = { lat: Number(latParam), lng: Number(lngParam) };
    }
  } else if (hasCoords) {
    const lat = Number(latParam);
    const lng = Number(lngParam);
    if (Math.abs(lat) > 90 || Math.abs(lng) > 180) {
      return NextResponse.json({ error: "invalid_coordinates" }, { status: 400 });
    }
    userCoords = { lat, lng };
    area = await resolveGovernorateFromCoords(lat, lng, lang);
  } else {
    return NextResponse.json({ error: "invalid_coordinates" }, { status: 400 });
  }

  const cacheKey = `${area.governorate.toLowerCase()}|${filter}|${lang}|${userCoords ? `${userCoords.lat.toFixed(2)},${userCoords.lng.toFixed(2)}` : "gov"}`;
  const cached = getCached(cacheKey);
  if (cached) {
    return NextResponse.json(cached);
  }

  const categoriesToQuery: NearbyCategory[] =
    filter === "all" ? ["hospital", "clinic", "lab", "pharmacy"] : [filter];

  const settled = await Promise.allSettled(
    categoriesToQuery.map((cat) => searchPhotonInGovernorate(area!, userCoords, cat, lang)),
  );

  const rawPlaces: NearbyPlace[] = [];
  for (const res of settled) {
    if (res.status === "fulfilled") {
      rawPlaces.push(...res.value);
    }
  }

  // Deduplicate cleanly
  const seen = new Set<string>();
  const places: NearbyPlace[] = [];
  for (const p of rawPlaces) {
    const key = `${p.name.toLowerCase()}|${p.lat.toFixed(3)}|${p.lng.toFixed(3)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    places.push(p);
  }

  // Sort by user distance if GPS is known, otherwise by distance from governorate center
  if (userCoords) {
    places.sort((a, b) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999));
  } else {
    places.sort(
      (a, b) =>
        haversineKm(area!.lat, area!.lng, a.lat, a.lng) -
        haversineKm(area!.lat, area!.lng, b.lat, b.lng),
    );
  }

  const payload: NearbyPayload = {
    governorate: area.governorate,
    hasUserLocation: Boolean(userCoords),
    center: { lat: area.lat, lng: area.lng, label: area.governorate },
    places: places.slice(0, 160),
  };

  if (places.length > 0) {
    setCached(cacheKey, payload);
  }

  return NextResponse.json(payload);
}
