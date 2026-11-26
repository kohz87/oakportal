import { createHash } from "node:crypto";
import type { Contact } from "@/generated/prisma/client";

export function contactFingerprint(contact: Contact, values: string[]): string {
  const payload = JSON.stringify([contact.canonicalName ?? "", contact.idNumberHash ?? "", [...values].sort()]);
  return createHash("sha256").update(payload).digest("hex");
}
