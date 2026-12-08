import Link from "next/link";
import type { ReactNode } from "react";
import type { KeyValuePair } from "@/components/ui";
import { fieldLabel } from "@/app/(staff)/documents/generate/_lib/field-label";
import { formatRelativeDateTime } from "@/lib/time/format";

export interface DocumentDetailSource {
  companyId: string | null;
  companyName: string;
  createdByName: string;
  updatedAt: Date;
  /** Fields of a Word document that Oakportal has no record of, printed blank. */
  leftBlank?: string[];
}

// The Details card, as the mockup has it: company (a link), who made it, when it changed, and when it was signed.
export function documentDetailPairs(doc: DocumentDetailSource, signedAt: Date | null, sharePoint: ReactNode = null): KeyValuePair[] {
  const blank = [...new Set((doc.leftBlank ?? []).map(fieldLabel))];
  return [
    ["Company", doc.companyId ? <Link key="company" href={"/companies/" + doc.companyId}>{doc.companyName}</Link> : "No company"],
    ["Created by", doc.createdByName || "Unknown"],
    ["Updated", formatRelativeDateTime(doc.updatedAt)],
    ["Signed on", signedAt ? formatRelativeDateTime(signedAt) : "—"],
    ...(sharePoint ? [["SharePoint", sharePoint] as KeyValuePair] : []),
    ...(blank.length > 0 ? [["Left blank", blank.join(", ")] as KeyValuePair] : []),
  ];
}
