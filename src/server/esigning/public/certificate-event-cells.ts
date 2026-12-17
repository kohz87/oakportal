import { formatDate, formatDateTime } from "@/lib/time/format";
import type { CertificateEventLine } from "./collapse-certificate-events";

// One audit event as its Event, Details and Date cells. An event staff started (or the system sent) names the signer it was
// done to ("to ZZ UX TEST Signer") and shows no IP: the staff address stays in the database and audit log for internal use. Only the
// signer's own events carry an IP.
export function certificateEventCells(e: CertificateEventLine): { event: string; details: string; date: string } {
  const who = e.who ? (e.linkOnly ? "for " : e.staff || e.to ? "to " : "") + e.who : "";
  const ip = e.ip && !e.staff && !e.to ? "IP " + e.ip : "";
  const details = [who, ip].filter(Boolean).join(" · ") || "-";
  const time = (d: Date) => formatDateTime(d).slice(-5);
  // A folded run that crosses midnight shows the end date too.
  const sameMinute = e.until && formatDate(e.until) === formatDate(e.at) && time(e.until) === time(e.at);
  const span = e.until && !sameMinute ? "-" + (formatDate(e.until) === formatDate(e.at) ? "" : formatDate(e.until) + ", ") + time(e.until) : "";
  return { event: e.label, details, date: formatDate(e.at) + ", " + time(e.at) + span };
}
