import { humanizeEnum } from "@/lib/labels/humanize-enum";

// "ACCOUNTS_PAYABLE" becomes "Accounts payable"; "CPF_SUBMISSION" becomes "CPF submission".
export function categoryLabel(value: string): string {
  return value ? humanizeEnum(value) : "";
}
