import { joinNames } from "@/lib/labels/join-names";
import type { SentCompany } from "@/server/generation/signing/send-batch-company";

// What there is to know about an envelope that was handed to e-signing. Empty when all went as it should.
export function sentMessage({ status, notMailed, notRecorded, mailOff, changed }: Pick<SentCompany, "status" | "notMailed" | "notRecorded" | "mailOff" | "changed">): string {
  if (status === "draft") return "Ready in e-signing. Not sent.";
  if (status === "elsewhere") return "This envelope was changed in e-signing after it was made here, so it was not sent. Finish it there.";
  if (status === "changed") return joinNames(changed.map(({ title }) => title)) + (changed.length === 1 ? " was changed after it was made here. Look at it before it goes out." : " were changed after they were made here. Look at them before they go out.");
  const unmailed = mailOff ? "Email is not set up, so nobody got an email. Copy the signing links from the envelope." : notMailed.length === 0 ? "" : "The email to " + joinNames(notMailed) + " did not go out. Send it again from the envelope.";
  const unrecorded = mailOff || notRecorded.length === 0 ? "" : "No email is recorded for " + joinNames(notRecorded) + ". Send it again from the envelope.";
  return [status === "already" ? "It was sent before, so it was not sent again." : "", unmailed, unrecorded].filter(Boolean).join(" ");
}
