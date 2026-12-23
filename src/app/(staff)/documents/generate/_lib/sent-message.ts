import { joinNames } from "@/lib/labels/join-names";
import type { SentCompany } from "@/server/generation/signing/send-batch-company";
import { fewNames } from "./few-names";

// What there is to know about an envelope that was handed to e-signing. Empty when all went as it should.
export function sentMessage({ status, notMailed, notRecorded, mailOff, changed, now }: Omit<SentCompany, "envelopeId">): string {
  if (status === "draft") return "Ready in e-signing. Not sent.";
  if (status === "elsewhere") return "This envelope was changed in e-signing after it was made here, so it was not sent. Finish it there.";
  if (status === "voided" || status === "declined" || status === "expired") return "This envelope was sent before and " + { voided: "was voided", declined: "a signer declined", expired: "has expired" }[status] + ", so nothing was sent now.";
  if (status === "changed") {
    const parts = [...changed.map(({ title, what }) => title + " is not as you saw it (" + fewNames(what) + ")."), ...(now && now.what.length > 0 ? ["Who signs is not as you saw it (" + fewNames(now.what) + ")."] : [])];
    return parts.join(" ") + " Look at " + (parts.length === 1 ? "it" : "them") + " before " + (parts.length === 1 ? "it goes" : "they go") + " out.";
  }
  const unmailed = mailOff ? "Email is not set up, so nobody got an email. Copy the signing links from the envelope." : notMailed.length === 0 ? "" : "The email to " + joinNames(notMailed) + " did not go out. Send it again from the envelope.";
  const unrecorded = mailOff || notRecorded.length === 0 ? "" : "No email is recorded for " + joinNames(notRecorded) + ". Send it again from the envelope.";
  return [status === "already" ? "It was sent before, so it was not sent again." : "", unmailed, unrecorded].filter(Boolean).join(" ");
}
