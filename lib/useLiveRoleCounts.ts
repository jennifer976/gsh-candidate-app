import { useQuery } from "@tanstack/react-query";
import { fetchPublicExternalJobListings } from "@/lib/api-client";

/**
 * Countries the app shows as photo cards, with the guide slug and the photo
 * of a real place. Only countries with a real city photo are listed.
 */
export const COUNTRY_CARDS: { code: string; name: string; slug: string }[] = [
  { code: "US", name: "United States", slug: "usa" },
  { code: "DE", name: "Germany", slug: "germany" },
  { code: "AU", name: "Australia", slug: "australia" },
  { code: "GB", name: "United Kingdom", slug: "uk" },
  { code: "CA", name: "Canada", slug: "canada" },
  { code: "AE", name: "United Arab Emirates", slug: "uae" },
  { code: "IE", name: "Ireland", slug: "ireland" },
  { code: "NL", name: "Netherlands", slug: "netherlands" },
];

/**
 * Live role count per country, counted the same way as the website:
 * one request per country asking for one listing, then reading the total.
 */
export function useLiveRoleCounts() {
  return useQuery({
    queryKey: ["live-role-counts", COUNTRY_CARDS.map((c) => c.code).join(",")],
    staleTime: 10 * 60_000,
    queryFn: async () => {
      const counts = new Map<string, number>();
      await Promise.all(
        COUNTRY_CARDS.map(async ({ code }) => {
          try {
            const res = await fetchPublicExternalJobListings({ country: code, perPage: 1 });
            const total = Number(res?.total);
            if (Number.isFinite(total)) counts.set(code, total);
          } catch {
            // Leave this country out rather than show a wrong number.
          }
        }),
      );
      return counts;
    },
  });
}
