import { humanizeEnum } from "@/lib/labels/humanize-enum";
import { shownCode } from "@/lib/labels/shown-code";

// The action of an audit entry in words, where there is room for more than the pill (detail heading, filter chip).
const TITLES: Record<string, string> = {
  // Staff were shown the link; whether it was copied is not known. The stored code keeps its old name so old entries still read.
  ESIGNING_LINK_COPIED: "Signing link shown to staff",
  ESIGNING_SIGN_NOW_STARTED: "Signer opened Sign now from Oakportal",
  ESIGNING_SIGN_NOW_OPENED: "Signing page opened from Oakportal",
  GENERATION_RECORD_CHANGED: "Company details changed for documents",
  GENERATION_ID_NUMBERS_INCLUDED: "ID numbers included in documents",
  GENERATION_TEMPLATE_RENEWED: "Newer version of the template used",
};

export function auditActionTitle(action: string): string {
  return TITLES[action] ?? humanizeEnum(shownCode(action));
}
