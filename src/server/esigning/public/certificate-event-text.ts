import { formatDate, formatDateTime } from "@/lib/time/format";
import type { CertificateEventLine } from "./collapse-certificate-events";

// One audit-trail line. An event staff started (or the system sent) names the signer it was done to ("to Mei Ling Tan") and
// shows no IP at all: the staff address stays in the database and audit log for internal use. Only the signer's own events carry an IP.
export function certificateEventText(e: CertificateEventLine): string {
  const who = e.who ? (e.linkOnly ? " · for " : e.staff || e.to ? " · to " : " · ") + e.who : "";
  const ip = e.ip && !e.staff && !e.to ? " · IP " + e.ip : "";
  const time = (d: Date) => formatDateTime(d).slice(-5);
  // A folded run that crosses midnight shows the end date too.
  const sameMinute = e.until && formatDate(e.until) === formatDate(e.at) && time(e.until) === time(e.at);
  const span = e.until && !sameMinute ? "-" + (formatDate(e.until) === formatDate(e.at) ? "" : formatDate(e.until) + " ") + time(e.until) : "";
  return formatDate(e.at) + " " + time(e.at) + span + "  " + e.label + who + ip;
}
