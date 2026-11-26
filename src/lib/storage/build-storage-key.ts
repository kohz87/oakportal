import { sanitizeFileName } from "./sanitize-file-name";

const YEAR_MONTH = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Singapore",
  year: "numeric",
  month: "2-digit",
});

// "<workspaceId>/<yyyy>/<mm>/<id>-<safe name>", with year and month in Singapore time.
export function buildStorageKey(workspaceId: string, at: Date, id: string, name: string): string {
  const parts = YEAR_MONTH.formatToParts(at);
  const year = parts.find((p) => p.type === "year")?.value ?? "0000";
  const month = parts.find((p) => p.type === "month")?.value ?? "00";
  return [workspaceId, year, month, id + "-" + sanitizeFileName(name)].join("/");
}
