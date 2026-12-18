import { humanizeEnum } from "@/lib/labels/humanize-enum";
import { companyVerificationText, type CompanyVerificationView } from "./company-verification-text";

// The Entity status fact: ACRA's own status when an ACRA record is held; otherwise the company's status from its BizFile; otherwise "Not available".
// The hover text is the verification sentence, so the source and its date stay reachable.
export function acraEntityStatusText(companyStatus: string, verification: CompanyVerificationView): { value: string; tooltip: string } {
  const tooltip = companyVerificationText(companyStatus, verification).tooltip;
  if (verification.acra) return { value: humanizeEnum(verification.acra.entityStatus), tooltip };
  if (verification.bizfile) return { value: humanizeEnum(companyStatus), tooltip };
  return { value: "Not available", tooltip };
}
