import { parseCsvText } from "@/lib/csv/parse-csv-text";

export const SSIC_CSV_MAX_ROWS = 5000;

export type SsicCsvRow = { code: string; description: string };

export type SsicCsvReading = {
  rows: SsicCsvRow[];
  skipped: number;
  duplicates: number;
  tooMany: boolean;
};

// Reads an SSIC list from CSV text with two columns, code and description. A header row ("code, description") is optional
// and is not counted. Only a 5-digit code with a description is kept; anything else (section letters, divisions, 2 to 4
// digit classes, blank descriptions) is counted as skipped. A code that repeats keeps its last description and is counted
// as a duplicate. More than 5,000 data rows returns no rows and sets tooMany.
export function readSsicCsv(text: string): SsicCsvReading {
  let lines = parseCsvText(text);
  const first = lines[0];
  const headerCode = (first?.[0] ?? "").trim().toLowerCase();
  const headerDescription = (first?.[1] ?? "").trim().toLowerCase();
  if (first && (headerCode === "code" || (!/^\d{5}$/.test(headerCode) && headerDescription === "description"))) {
    lines = lines.slice(1);
  }
  if (lines.length > SSIC_CSV_MAX_ROWS) return { rows: [], skipped: 0, duplicates: 0, tooMany: true };
  const byCode = new Map<string, string>();
  let skipped = 0;
  let duplicates = 0;
  for (const line of lines) {
    const code = (line[0] ?? "").trim();
    const description = (line[1] ?? "").replace(/\s+/g, " ").trim().slice(0, 300).trim();
    if (!/^\d{5}$/.test(code) || description === "") {
      skipped++;
      continue;
    }
    if (byCode.has(code)) duplicates++;
    byCode.set(code, description);
  }
  const rows = [...byCode].map(([code, description]) => ({ code, description }));
  return { rows, skipped, duplicates, tooMany: false };
}
