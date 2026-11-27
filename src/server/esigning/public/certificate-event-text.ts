import { formatDate, formatDateTime } from "@/lib/time/format";
import type { CertificateEventLine } from "./collapse-certificate-events";

// One audit-trail line. An event staff started (or the system sent) names the signer it was done to ("to Mei Ling Tan"), and
// labels the address as staff's own, so a staff IP never reads as the signer's.
export function certificateEventText(e: CertificateEventLine): string {
  const who = e.who ? (e.staff || e.to ? " · to " : " · ") + e.who : "";
  const ip = e.ip ? (e.staff ? " · staff IP " : " · IP ") + e.ip : "";
  const time = (d: Date) => formatDateTime(d).slice(-5);
  // A folded run that crosses midnight shows the end date too.
  const span = e.until ? "-" + (formatDate(e.until) === formatDate(e.at) ? "" : formatDate(e.until) + " ") + time(e.until) : "";
  return formatDate(e.at) + " " + time(e.at) + span + "  " + e.label + who + ip;
}
