import Link from "next/link";
import type { KeyValuePair } from "@/components/ui";
import { formatDateTime } from "@/lib/time/format";

export interface DocumentDetailSource {
  companyName: string;
  companyUen: string;
  templateName: string;
  createdByName: string;
  createdAt: Date;
  finalizedAt: Date | null;
  finalizedByName: string;
  unfinalizedAt: Date | null;
  vaultDocumentId: string | null;
}

// The Details card: what the document is and what happened to it.
export function documentDetailPairs(doc: DocumentDetailSource): KeyValuePair[] {
  const company = doc.companyName ? doc.companyName + " · " + doc.companyUen : "No company";
  const finalised = doc.finalizedAt
    ? formatDateTime(doc.finalizedAt) + (doc.finalizedByName ? " by " + doc.finalizedByName : "")
    : "Not yet";
  return [
    ["Company", company],
    ["Template", doc.templateName || "No template"],
    ["Created by", doc.createdByName || "Unknown"],
    ["Created", formatDateTime(doc.createdAt)],
    ["Finalised", finalised],
    ["Unlocked", doc.unfinalizedAt ? formatDateTime(doc.unfinalizedAt) : "Not unlocked"],
    [
      "Vault copy",
      doc.vaultDocumentId ? <Link href={"/documents/vault/" + doc.vaultDocumentId}>Open in vault</Link> : "Filed when finalised",
    ],
  ];
}

