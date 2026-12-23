import { joinNames } from "@/lib/labels/join-names";
import type { SentCompany } from "@/server/generation/signing/send-batch-company";

// What there is to know about an envelope that was handed to e-signing. Empty when all went as it should.
export function sentMessage({ status, notMailed, mailOff }: Pick<SentCompany, "status" | "notMailed" | "mailOff">): string {
  if (status === "already") return "It was sent before, so it was not sent again.";
  if (status === "draft") return "Ready in e-signing. Not sent.";
  if (mailOff) return "Email is not set up, so nobody got an email. Copy the signing links from the envelope.";
  return notMailed.length === 0 ? "" : "The email to " + joinNames(notMailed) + " did not go out. Send it again from the envelope.";
}
