/**
 * Pure helpers for the native sign-up questions (the four questions, the finish choice and part 2).
 * Same rules as the website's flow. No React Native imports, so Node tests can load this file.
 */

export type CandidateCategories = {
  version: string;
  families: { key: string; label: string; titles: string[] }[];
  experienceBands: { key: string; label: string; short: string }[];
  highestQualifications: { key: string; label: string }[];
  sectors: { key: string; label: string }[];
  liveQuickCountries: string[];
  targetQuickCountries: string[];
};

export type OnboardingState = {
  cards: { next: string | null; plan?: string[]; part2Plan?: string[] };
  progress?: { part: 1 | 2; n: number; total: number } | null;
  finish?: string | null;
  resume?: { kind: "card" | "dashboard"; card?: string };
  timestamps?: { first4CompletedAt?: string | null; choice?: "now" | "later" | null };
  answers?: {
    occupationCode?: string | null;
    jobTitle?: string | null;
    yearsBand?: string | null;
    targetOrder?: string[] | null;
    remoteAnywhere?: boolean | null;
    anywhere?: boolean | null;
  };
  profileAnswers?: {
    jobFamily?: string | null;
    experienceBand?: string | null;
    highestQualification?: string | null;
    sector?: string | null;
    mobilityPreference?: "move" | "remote" | "either" | null;
  };
  options?: { categories?: CandidateCategories };
  /** Saved answers for the one-screen profile step, with older answers mapped by the backend. */
  profileStep?: {
    role?: { scheme?: string; code?: string; label?: string | null; schemeVersion?: string } | null;
    skills?: string[] | null;
    countries?: string[] | null;
    remoteAnywhere?: boolean | null;
    rightToWork?: "needs_sponsorship" | "has_right" | "both" | null;
    optIn?: boolean | null;
    complete?: boolean;
  };
};

export const PART1 = ["01-job", "02-years", "03-live", "04-targets"] as const;
export type Part1Card = (typeof PART1)[number];
export type Part1Answered = Record<Part1Card, boolean>;

export const PART2_KINDS = ["05a-qualification", "05b-sector", "05-work", "06-visa", "07-start", "08-registration"] as const;
export type Part2Kind = (typeof PART2_KINDS)[number];

export const MAX_TARGETS = 3;

/** Pack 183 answer keys, in the same order as the labels on screen. */
export const START_KEYS = ["straight_away", "within_1_month", "1_to_3_months", "more_than_3_months"] as const;
export const YES_NO_KEYS = ["yes", "no", "not_sure"] as const;
export const REGISTRATION_KEYS = [
  "registered",
  "applied_waiting",
  "decision_further_steps",
  "not_started",
  "not_needed",
  "not_sure",
] as const;

export const EMPTY_CATEGORIES: CandidateCategories = {
  version: "",
  families: [],
  experienceBands: [],
  highestQualifications: [],
  sectors: [],
  liveQuickCountries: [],
  targetQuickCountries: [],
};

type KeyLabel = { key: string; label: string };
const isKeyLabel = (row: unknown): row is KeyLabel =>
  Boolean(row) && typeof (row as KeyLabel).key === "string" && typeof (row as KeyLabel).label === "string";
const isCode = (row: unknown): row is string => typeof row === "string" && /^[A-Z]{2}$/.test(row);
const keep = <T>(value: unknown, ok: (row: unknown) => row is T): T[] => (Array.isArray(value) ? value.filter(ok) : []);
const strings = (value: unknown): string[] =>
  Array.isArray(value) ? (value.filter((item) => typeof item === "string") as string[]) : [];

/** The set lists as the API sent them (GET /candidate/categories). Anything malformed is dropped. */
export function cleanCategories(raw: unknown): CandidateCategories {
  if (!raw || typeof raw !== "object") return EMPTY_CATEGORIES;
  const r = raw as Record<string, unknown>;
  return {
    version: typeof r.version === "string" ? r.version : "",
    families: keep(r.families, isKeyLabel).map((f) => ({
      key: f.key,
      label: f.label,
      titles: strings((f as unknown as { titles?: unknown }).titles),
    })),
    experienceBands: keep(r.experienceBands, isKeyLabel).map((b) => ({
      key: b.key,
      label: b.label,
      short: typeof (b as unknown as { short?: unknown }).short === "string" ? (b as unknown as { short: string }).short : "",
    })),
    highestQualifications: keep(r.highestQualifications, isKeyLabel).map(({ key, label }) => ({ key, label })),
    sectors: keep(r.sectors, isKeyLabel).map(({ key, label }) => ({ key, label })),
    liveQuickCountries: keep(r.liveQuickCountries, isCode),
    targetQuickCountries: keep(r.targetQuickCountries, isCode),
  };
}

export function hasCategories(c: CandidateCategories): boolean {
  return c.families.length > 0 && c.experienceBands.length > 0;
}

export type ResidenceProfile = { currentResidenceCountry?: string | null } | null | undefined;

export function part1Answered(state: OnboardingState | null | undefined, profile: ResidenceProfile): Part1Answered {
  const answers = state?.answers || {};
  return {
    "01-job": Boolean(state?.profileAnswers?.jobFamily || answers.occupationCode),
    "02-years": Boolean(answers.yearsBand),
    "03-live": Boolean(profile?.currentResidenceCountry),
    "04-targets": (answers.targetOrder?.length ?? 0) > 0 || answers.remoteAnywhere === true || answers.anywhere === true,
  };
}

/** The first part 1 question after `from` (or from the start) that is not answered and not skipped. */
export function nextPart1(from: Part1Card | null, answered: Part1Answered, skipped: ReadonlySet<Part1Card>): Part1Card | null {
  const start = from ? PART1.indexOf(from) + 1 : 0;
  for (let i = start; i < PART1.length; i += 1) {
    if (!answered[PART1[i]] && !skipped.has(PART1[i])) return PART1[i];
  }
  return null;
}

export function previousPart1(current: Part1Card): Part1Card | null {
  const index = PART1.indexOf(current);
  return index > 0 ? PART1[index - 1] : null;
}

export function allPart1Answered(answered: Part1Answered): boolean {
  return PART1.every((card) => answered[card]);
}

export function part2Kind(card: string | null | undefined): Part2Kind | null {
  if (!card) return null;
  const kind = card.split(":")[0];
  return (PART2_KINDS as readonly string[]).includes(kind) ? (kind as Part2Kind) : null;
}

/** "05-work:CA" gives "CA". */
export function cardCountry(card: string): string {
  return card.includes(":") ? card.slice(card.indexOf(":") + 1) : "";
}

function planOf(state: OnboardingState | null | undefined): string[] {
  return state?.cards?.part2Plan || state?.cards?.plan || [];
}

/** The part 2 card to show: the server's next card, or the next in the plan that was not skipped. Null ends part 2. */
export function nextPart2(state: OnboardingState | null | undefined, skipped: ReadonlySet<string>): string | null {
  const next = state?.cards?.next ?? null;
  if (!part2Kind(next)) return null;
  if (!skipped.has(next as string)) return next;
  return afterSkip(state, next as string, skipped);
}

/** After skipping `current`, the next plan card that was not skipped. */
export function afterSkip(state: OnboardingState | null | undefined, current: string, skipped: ReadonlySet<string>): string | null {
  const plan = planOf(state);
  for (let i = plan.indexOf(current) + 1; i < plan.length; i += 1) {
    if (part2Kind(plan[i]) && !skipped.has(plan[i])) return plan[i];
  }
  return null;
}

export type JobMatch = { title: string; familyKey: string; familyLabel: string; isFamily: boolean };

function norm(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

/** Type-ahead for question 1: listed titles first (starts-with before contains), then families. */
export function searchJobs(query: string, categories: CandidateCategories, limit = 6): JobMatch[] {
  const q = norm(query);
  if (q.length < 2) return [];
  const starts: JobMatch[] = [];
  const contains: JobMatch[] = [];
  for (const family of categories.families) {
    for (const title of family.titles) {
      const t = norm(title);
      const row = { title, familyKey: family.key, familyLabel: family.label, isFamily: false };
      if (t.startsWith(q)) starts.push(row);
      else if (t.includes(q)) contains.push(row);
    }
  }
  const families = categories.families
    .filter((family) => family.key !== "other" && norm(family.label).includes(q))
    .map((family) => ({ title: family.label, familyKey: family.key, familyLabel: family.label, isFamily: true }));
  return [...starts, ...contains, ...families].slice(0, limit);
}

export function editDistance(a: string, b: string): number {
  const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    let diagonal = prev[0];
    prev[0] = i;
    for (let j = 1; j <= b.length; j += 1) {
      const above = prev[j];
      prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, diagonal + (a[i - 1] === b[j - 1] ? 0 : 1));
      diagonal = above;
    }
  }
  return prev[b.length];
}

/** A listed title spelled close to what was typed. */
export function closeListedTitle(typed: string, categories: CandidateCategories): JobMatch | null {
  const t = norm(typed);
  if (t.length < 4) return null;
  let best: JobMatch | null = null;
  let bestScore = Infinity;
  for (const family of categories.families) {
    for (const title of family.titles) {
      const n = norm(title);
      if (n === t) return { title, familyKey: family.key, familyLabel: family.label, isFamily: false };
      const score = editDistance(t, n);
      if (score <= Math.max(1, Math.floor(n.length / 5)) && score < bestScore) {
        best = { title, familyKey: family.key, familyLabel: family.label, isFamily: false };
        bestScore = score;
      }
    }
  }
  return best;
}

/** Up to `max` countries; Remote work and Anywhere are separate switches. */
export function toggleCountry(list: string[], code: string, max = MAX_TARGETS): { list: string[]; capped: boolean } {
  if (list.includes(code)) return { list: list.filter((item) => item !== code), capped: false };
  if (list.length >= max) return { list, capped: true };
  return { list: [...list, code], capped: false };
}

/** Countries ordered by live roles, most first, so no country leads by default. Ties keep the list order. */
export function sortByCount(codes: readonly string[], counts: Record<string, number>): string[] {
  return codes
    .map((code, index) => ({ code, index }))
    .sort((a, b) => (counts[b.code] ?? -1) - (counts[a.code] ?? -1) || a.index - b.index)
    .map((row) => row.code);
}

export function mobilityLabel(input: { countries: number; remote: boolean; anywhere: boolean }): "moving" | "remote" | "either" | null {
  const moving = input.countries > 0 || input.anywhere;
  if (input.remote && moving) return "either";
  if (input.remote) return "remote";
  if (moving) return "moving";
  return null;
}

/** "Canada", "Canada and Germany", "Canada, Germany and Australia". */
export function joinCountries(names: string[]): string {
  if (names.length <= 1) return names.join("");
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

/** Total live roles across the picked countries, or null until every count is known. */
export function totalForCountries(codes: string[], counts: Record<string, number>): number | null {
  if (codes.length === 0 || codes.some((code) => counts[code] === undefined)) return null;
  return codes.reduce((sum, code) => sum + counts[code], 0);
}

/**
 * Website gate for the four country regulator lines (Pack 183 / backend
 * hasRegulatorLines + REGULATOR_LINE_COUNTRIES in
 * src/domain/candidateOnboarding/options.ts).
 *
 * hasRegulatorLines is true only for nursing and midwifery jobs
 * (regulatorLines: true on nursing.registered_nurse, nursing.midwife,
 * nursing.nurse_practitioner and nursing.enrolled_or_lpn). In the current
 * categories list that is the nursing_midwifery family, plus those legacy codes.
 * The lines themselves exist only for the UK, Australia, Canada and Germany.
 */
export const REGULATOR_LINE_COUNTRIES = ["GB", "AU", "CA", "DE"] as const;
export const NURSING_FAMILY_KEY = "nursing_midwifery";

export function hasRegulatorLines(input: {
  familyKey?: string | null;
  occupationCode?: string | null;
} | null | undefined): boolean {
  if (!input) return false;
  if (input.familyKey === NURSING_FAMILY_KEY) return true;
  return Boolean(input.occupationCode?.startsWith("nursing."));
}

export function showRegulator(input: {
  familyKey?: string | null;
  occupationCode?: string | null;
  country?: string | null;
} | null | undefined): boolean {
  const country = input?.country;
  return Boolean(
    country &&
      (REGULATOR_LINE_COUNTRIES as readonly string[]).includes(country) &&
      hasRegulatorLines(input),
  );
}
