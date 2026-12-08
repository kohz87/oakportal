import type { EsigningSharePointFiling } from "@/generated/prisma/client";
import { generatedFileName } from "./generated-file-name";
import { signedFileName } from "./signed-file-name";

// The name a filing's file is first tried under in SharePoint.
export function filingFileName(row: EsigningSharePointFiling, maxLength: number): string {
  return row.generatedDocumentId ? generatedFileName(row.documentTitleSnapshot, maxLength) : signedFileName(row.documentTitleSnapshot, maxLength);
}
