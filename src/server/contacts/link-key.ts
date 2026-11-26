import type { CompanyContact } from "@/generated/prisma/client";

export function linkKey(link: CompanyContact): string {
  return link.companyId + "|" + link.relationship;
}
