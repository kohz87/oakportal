import { COMPANY_ID_PATTERN } from "@/lib/validation/company-id-pattern";

// The company id the op_company cookie names, or null for no value, "all" or anything that is not an id.
export function parseCompanyCookie(raw: string | undefined): string | null {
  return raw && raw !== "all" && COMPANY_ID_PATTERN.test(raw) ? raw : null;
}
