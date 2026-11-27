import { singaporeParts } from "@/lib/time/singapore-parts";

// A safe download name such as "audit-kopi-lane-holdings-2026-11-27.csv": the part is lower-cased and cut to letters,
// digits and dashes (no path or header characters can get through); the date is the Singapore day.
export function csvFileName(base: string, part = "", now: Date = new Date()): string {
  const slug = part.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);
  const p = singaporeParts(now);
  const day = [String(p.year), String(p.month).padStart(2, "0"), String(p.day).padStart(2, "0")].join("-");
  return [base, slug, day].filter(Boolean).join("-") + ".csv";
}
