const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTHS_LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

function londonParts(d: Date): { day: number; month: number; year: number } | null {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", day: "numeric", month: "numeric", year: "numeric" }).formatToParts(d);
  const day = Number(parts.find((p) => p.type === "day")?.value);
  const month = Number(parts.find((p) => p.type === "month")?.value);
  const year = Number(parts.find((p) => p.type === "year")?.value);
  if (!day || !month || !year) return null;
  return { day, month, year };
}

function ordinalDay(day: number): string {
  const teen = day % 100 >= 11 && day % 100 <= 13;
  const suffix = teen ? "th" : day % 10 === 1 ? "st" : day % 10 === 2 ? "nd" : day % 10 === 3 ? "rd" : "th";
  return `${day}${suffix}`;
}

/**
 * "4th Dec" style date (UK time), with the year when it is not this year ("4th Oct 2025").
 * Pass long: true for the spoken form ("4th October 2025"). Null for a missing or invalid date.
 */
export function ordinalShortDate(
  iso: string | undefined | null,
  opts: { now?: number; long?: boolean } = {},
): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (!Number.isFinite(d.getTime())) return null;
  const p = londonParts(d);
  const thisYear = londonParts(new Date(opts.now ?? Date.now()))?.year;
  if (!p) return null;
  const month = (opts.long ? MONTHS_LONG : MONTHS)[p.month - 1];
  const year = thisYear && p.year !== thisYear ? ` ${p.year}` : "";
  return `${ordinalDay(p.day)} ${month}${year}`;
}

/**
 * "Posted ..." line for job cards (English) and the same line in full words for screen readers.
 * Today, 1 to 6 days as 3d, 7 to 55 days as 2w, 56 days or more as a date ("Posted 4th Oct").
 * Null for a missing, invalid or future date.
 */
export function postedAgo(
  iso: string | undefined | null,
  now = Date.now(),
): { label: string; spoken: string } | null {
  if (!iso) return null;
  const time = new Date(iso).getTime();
  if (!Number.isFinite(time)) return null;
  const diff = now - time;
  if (diff < 0) return null;
  const days = Math.floor(diff / 86400000);
  if (days === 0) return { label: "Posted today", spoken: "Posted today" };
  if (days < 7) return { label: `Posted ${days}d ago`, spoken: `Posted ${days} ${days === 1 ? "day" : "days"} ago` };
  if (days < 56) {
    const w = Math.floor(days / 7);
    return { label: `Posted ${w}w ago`, spoken: `Posted ${w} ${w === 1 ? "week" : "weeks"} ago` };
  }
  const short = ordinalShortDate(iso, { now });
  const long = ordinalShortDate(iso, { now, long: true });
  if (!short || !long) return null;
  return { label: `Posted ${short}`, spoken: `Posted ${long}` };
}

export function postedAgoLabel(iso: string | undefined | null, now = Date.now()): string | null {
  return postedAgo(iso, now)?.label ?? null;
}

const SYMBOL: Record<string, string> = { GBP: "£", EUR: "€", USD: "$" };
const PERIOD: Record<string, string> = { year: "a year", month: "a month", week: "a week", day: "a day", hour: "an hour" };

/**
 * Salary line for job cards (English): "£49,387 to £56,515 a year".
 * Returns null when there is no salary, no currency or an amount of 0, so the card shows the location instead.
 * The pay period is added only when the listing states one; nothing is assumed.
 */
export function salaryLine(job: {
  minSalary?: number | null;
  maxSalary?: number | null;
  salaryCurrency?: string | null;
  salaryPeriod?: string | null;
}): string | null {
  if (job.minSalary == null || !Number.isFinite(job.minSalary) || job.minSalary <= 0) return null;
  const cur = String(job.salaryCurrency ?? "").trim().toUpperCase();
  if (!cur) return null;
  const sym = SYMBOL[cur] ?? `${cur} `;
  const money = (n: number) => `${sym}${Math.round(n).toLocaleString("en-GB")}`;
  const range =
    job.maxSalary != null && job.maxSalary > job.minSalary
      ? `${money(job.minSalary)} to ${money(job.maxSalary)}`
      : money(job.minSalary);
  const period = PERIOD[String(job.salaryPeriod ?? "").trim().toLowerCase()];
  return period ? `${range} ${period}` : range;
}
