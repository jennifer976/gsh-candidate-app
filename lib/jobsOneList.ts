import type { ExternalJobListingPublic, Job } from "@/types/models";

/** One row in the single jobs list, tagged with where it came from. */
export type JobsListEntry =
  | { source: "direct"; job: Job }
  | { source: "external"; job: ExternalJobListingPublic; agencySubmitted: boolean };

type ExternalRow = ExternalJobListingPublic & { agencySubmitted?: boolean };

export function isAgencySubmitted(row: ExternalJobListingPublic): boolean {
  const r = row as ExternalRow;
  return r.sourceType === "agency_submitted" || r.agencySubmitted === true;
}

/** A role posted on Global Sponsor Hub: a direct role or an agency role submitted here. */
export function isPostedOnHub(entry: JobsListEntry): boolean {
  if (entry.source === "direct") {
    const kind = entry.job.listingKind;
    return !kind || kind === "direct";
  }
  return entry.agencySubmitted;
}

export function isFeaturedEntry(entry: JobsListEntry): boolean {
  return entry.source === "direct" ? Boolean(entry.job.featured) : Boolean(entry.job.isFeatured);
}

function addedTime(entry: JobsListEntry): number {
  const j = entry.job as Job & ExternalJobListingPublic;
  const raw = (entry.source === "external" ? j.externalPostedAt : undefined) ?? j.createdAt ?? j.updatedAt ?? "";
  const t = new Date(raw).getTime();
  return Number.isFinite(t) ? t : 0;
}

function salaryValue(entry: JobsListEntry): number {
  const j = entry.job as Job;
  const max = typeof j.maxSalary === "number" ? j.maxSalary : null;
  const min = typeof j.minSalary === "number" ? j.minSalary : null;
  if (max != null && min != null) return Math.max(max, min);
  if (max != null) return max;
  if (min != null) return min;
  return -1;
}

function normalizedText(value: string | undefined | null): string {
  return (value ?? "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function canonicalUrl(value: string | undefined | null): string | undefined {
  if (!value?.trim()) return undefined;
  try {
    const url = new URL(value.trim());
    url.hash = "";
    for (const key of [...url.searchParams.keys()]) {
      if (/^(?:utm_.+|ref|source|campaign|fbclid|gclid)$/i.test(key)) url.searchParams.delete(key);
    }
    url.hostname = url.hostname.toLowerCase();
    url.pathname = url.pathname.replace(/\/+$/, "") || "/";
    url.searchParams.sort();
    return url.toString();
  } catch {
    return undefined;
  }
}

function identity(entry: JobsListEntry): { url?: string; fallback?: string } {
  const j = entry.job as Job & ExternalJobListingPublic & { sourceJobUrl?: string; city?: string };
  const url = canonicalUrl(entry.source === "direct" ? j.sourceJobUrl || j.applicationUrl : j.applyUrl);
  const company = normalizedText(j.companyName);
  const title = normalizedText(j.title);
  const place =
    entry.source === "direct"
      ? j.location || [j.locationCity, j.locationCountry].filter(Boolean).join(", ")
      : j.location || j.city || j.country;
  const city = normalizedText(place?.split(/[,;]|\bor\b|\band\b/i)[0]);
  const fallback = company && title && city ? `${company}|${title}|${city}` : undefined;
  return { url, fallback };
}

/** First row wins: same source link, or same employer, title and city. */
function dedupe(entries: JobsListEntry[]): JobsListEntry[] {
  const urls = new Set<string>();
  const keys = new Set<string>();
  return entries.filter((entry) => {
    const { url, fallback } = identity(entry);
    if (url && urls.has(url)) return false;
    if (fallback && keys.has(fallback)) return false;
    if (url) urls.add(url);
    if (fallback) keys.add(fallback);
    return true;
  });
}

/**
 * The website jobs page as one list: direct roles, agency roles submitted on
 * Global Sponsor Hub and external listings, duplicates removed, then roles
 * posted on Global Sponsor Hub first and the rest after, newest first in each
 * group. Featured does not change the order. "salary" keeps the app's own
 * highest-salary sort across the whole list.
 */
export function buildOneJobsList(
  direct: Job[],
  external: ExternalJobListingPublic[],
  agency: ExternalJobListingPublic[],
  sort: "newest" | "salary",
): JobsListEntry[] {
  const seen = new Set<string>();
  const externalEntries: JobsListEntry[] = [];
  for (const row of [...agency, ...external]) {
    if (!row?._id || seen.has(row._id)) continue;
    seen.add(row._id);
    externalEntries.push({ source: "external", job: row, agencySubmitted: isAgencySubmitted(row) });
  }
  const all: JobsListEntry[] = [
    ...direct.map((job) => ({ source: "direct" as const, job })),
    ...externalEntries,
  ];
  // Posted roles first so a duplicate keeps the Global Sponsor Hub copy.
  all.sort((a, b) => Number(isPostedOnHub(b)) - Number(isPostedOnHub(a)) || addedTime(b) - addedTime(a));
  const unique = dedupe(all);
  if (sort === "salary") return unique.sort((a, b) => salaryValue(b) - salaryValue(a));
  const posted = unique.filter(isPostedOnHub).sort((a, b) => addedTime(b) - addedTime(a));
  const rest = unique.filter((e) => !isPostedOnHub(e)).sort((a, b) => addedTime(b) - addedTime(a));
  return [...posted, ...rest];
}

/** Loads every page of a paged public list, so the one list can be ordered as a whole. */
export async function fetchAllPages<T extends { data: unknown[]; total: number; page: number; perPage: number }>(
  load: (page: number) => Promise<T>,
): Promise<T> {
  const first = await load(1);
  const perPage = first.perPage || first.data.length || 1;
  const pages = Math.max(1, Math.ceil((first.total || 0) / perPage));
  const data = [...first.data];
  for (let page = 2; page <= pages && page <= 20; page += 1) {
    const next = await load(page);
    data.push(...next.data);
  }
  return { ...first, data, page: 1 };
}
