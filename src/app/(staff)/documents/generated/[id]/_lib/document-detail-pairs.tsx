import Link from "next/link";
import type { KeyValuePair } from "@/components/ui";
import { formatRelativeDateTime } from "@/lib/time/format";

export interface DocumentDetailSource {
  companyId: string | null;
  companyName: string;
  createdByName: string;
  updatedAt: Date;
  finalizedAt: Date | null;
  finalizedByName: string;
  vaultDocumentId: string | null;
}

// The Details card, as the mockup has it: company (a link), who made it, when it changed, when it was signed off.
export function documentDetailPairs(doc: DocumentDetailSource): KeyValuePair[] {
  const finalized = doc.finalizedAt
    ? formatRelativeDateTime(doc.finalizedAt) + (doc.finalizedByName ? " by " + doc.finalizedByName : "")
    : "Not yet";
  const pairs: KeyValuePair[] = [
    ["Company", doc.companyId ? <Link key="company" href={"/companies/" + doc.companyId}>{doc.companyName}</Link> : "No company"],
    ["Created by", doc.createdByName || "Unknown"],
    ["Updated", formatRelativeDateTime(doc.updatedAt)],
    ["Finalized", finalized],
  ];
  if (doc.vaultDocumentId) pairs.push(["Vault copy", <Link key="vault" href={"/documents/vault/" + doc.vaultDocumentId}>Open in vault</Link>]);
  return pairs;
}
