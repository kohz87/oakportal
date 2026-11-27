import { formatDate, formatDateTime } from "@/lib/time/format";
import type { CertificateEventLine } from "./collapse-certificate-events";

// One audit-trail line. An event staff started names the signer it was done to ("to Mei Ling Tan") and labels the address as
// staff's own, so a staff IP never reads as the signer's.
export function certificateEventText(e: CertificateEventLine): string {
  const who = e.who ? (e.staff ? " · to " : " · ") + e.who : "";
  const ip = e.ip ? (e.staff ? " · staff IP " : " · IP ") + e.ip : "";
  const span = e.until ? "-" + formatDateTime(e.until).slice(-5) : "";
  return formatDate(e.at) + " " + formatDateTime(e.at).slice(-5) + span + "  " + e.label + who + ip;
}
