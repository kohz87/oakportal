// Date, datetime and money formatting. All dates are shown in Asia/Singapore.

const TIME_ZONE = "Asia/Singapore";
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MS_PER_DAY = 86_400_000;
const CURRENCY_PREFIX: Record<string, string> = { SGD: "S$" };

const PARTS_FORMAT = new Intl.DateTimeFormat("en-US", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "numeric",
  day: "numeric",
  hour: "numeric",
  minute: "numeric",
  hourCycle: "h23",
});

interface SgParts {
  year: number;
  month: number; // 1-12
  day: number;
  hour: number;
  minute: number;
}

// Calendar and clock fields of a moment, as seen in Singapore.
function singaporeParts(d: Date): SgParts {
  const found: Record<string, number> = {};
  for (const part of PARTS_FORMAT.formatToParts(d)) {
    if (part.type !== "literal") found[part.type] = Number(part.value);
  }
  return {
    year: found.year,
    month: found.month,
    day: found.day,
    hour: found.hour,
    minute: found.minute,
  };
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function groupThousands(n: number): string {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

// "25 Nov 2026"
export function formatDate(d: Date): string {
  const p = singaporeParts(d);
  return `${p.day} ${MONTHS[p.month - 1]} ${p.year}`;
}

// "25 Nov 2026, 11:24" (24-hour clock)
export function formatDateTime(d: Date): string {
  const p = singaporeParts(d);
  return `${formatDate(d)}, ${pad2(p.hour)}:${pad2(p.minute)}`;
}

// Integer cents to "S$1,200.00". Negative amounts are "-S$12.50".
// Currencies other than SGD are prefixed with their code, e.g. "USD 12.50".
export function formatMoneyCents(cents: number, currency = "SGD"): string {
  if (!Number.isFinite(cents)) throw new RangeError("cents must be a finite number");
  const whole = Math.round(cents);
  const sign = whole < 0 ? "-" : "";
  const abs = Math.abs(whole);
  const major = groupThousands(Math.floor(abs / 100));
  const minor = pad2(abs % 100);
  const prefix = CURRENCY_PREFIX[currency] ?? `${currency} `;
  return `${sign}${prefix}${major}.${minor}`;
}

// Whole Singapore calendar days from a to b (negative if b is earlier).
export function daysBetween(a: Date, b: Date): number {
  const dayNumber = (d: Date): number => {
    const p = singaporeParts(d);
    return Math.round(Date.UTC(p.year, p.month - 1, p.day) / MS_PER_DAY);
  };
  return dayNumber(b) - dayNumber(a);
}
