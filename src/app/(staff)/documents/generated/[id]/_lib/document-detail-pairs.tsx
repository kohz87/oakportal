import Link from "next/link";
import type { KeyValuePair } from "@/components/ui";
import { formatRelativeDateTime } from "@/lib/time/format";

export interface DocumentDetailSource {
  companyId: string | null;
  companyName: string;
  createdByName: string;
  updatedAt: Date;
}

// The Details card, as the mockup has it: company (a link), who made it, when it changed, and when it was signed.
export function documentDetailPairs(doc: DocumentDetailSource, signedAt: Date | null): KeyValuePair[] {
  return [
    ["Company", doc.companyId ? <Link key="company" href={"/companies/" + doc.companyId}>{doc.companyName}</Link> : "No company"],
    ["Created by", doc.createdByName || "Unknown"],
    ["Updated", formatRelativeDateTime(doc.updatedAt)],
    ["Signed on", signedAt ? formatRelativeDateTime(signedAt) : "—"],
  ];
}
