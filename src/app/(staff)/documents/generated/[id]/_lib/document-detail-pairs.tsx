import Link from "next/link";
import type { ReactNode } from "react";
import type { KeyValuePair } from "@/components/ui";
import { leftBlankText } from "@/app/(staff)/documents/generate/_lib/left-blank-text";
import { formatRelativeDateTime } from "@/lib/time/format";

export interface DocumentDetailSource {
  companyId: string | null;
  companyName: string;
  createdByName: string;
  updatedAt: Date;
  /** Details of people that are empty and print nothing. */
  leftBlank?: string[];
  /** What the fields somebody made are called among them, by key. */
  leftBlankNames?: Record<string, string>;
}

// The Details card, as the mockup has it: company (a link), who made it, when it changed, and when it was signed.
export function documentDetailPairs(doc: DocumentDetailSource, signedAt: Date | null, sharePoint: ReactNode = null): KeyValuePair[] {
  const blank = leftBlankText(doc.leftBlank ?? [], doc.leftBlankNames);
  return [
    ["Company", doc.companyId ? <Link key="company" href={"/companies/" + doc.companyId}>{doc.companyName}</Link> : "No company"],
    ["Created by", doc.createdByName || "Unknown"],
    ["Updated", formatRelativeDateTime(doc.updatedAt)],
    ["Signed on", signedAt ? formatRelativeDateTime(signedAt) : "—"],
    ...(sharePoint ? [["SharePoint", sharePoint] as KeyValuePair] : []),
    ...(blank ? [["Left blank", blank] as KeyValuePair] : []),
  ];
}
