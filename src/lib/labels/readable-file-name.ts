import { formatDate } from "@/lib/time/format";
import { humanizeEnum } from "./humanize-enum";
import { isCodeFileName } from "./is-code-file-name";
import { shortCompanyName } from "./short-company-name";

export interface ReadableFileNameInput {
  fileName: string;
  category: string | null;
  companyName: string | null;
  createdAt: Date;
}

// The name a list shows for a file. A normal file name stays as it is. A name that is only a code reads as
// "Accounts payable · Kopi Lane Holdings · 1 Dec 2026" (category, company, date); the raw name stays in File details.
export function readableFileName(input: ReadableFileNameInput): string {
  if (!isCodeFileName(input.fileName)) return input.fileName;
  const parts = [
    input.category ? humanizeEnum(input.category) : "Document",
    input.companyName ? shortCompanyName(input.companyName) : null,
    formatDate(input.createdAt),
  ];
  return parts.filter((part): part is string => part !== null).join(" · ");
}
