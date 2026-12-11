import { dateText } from "@/lib/labels/date-text";
import { humanizeEnum } from "@/lib/labels/humanize-enum";
import type { CompanyVerification } from "@/server/companies/load-company-verification";

// The page gets dates as Date objects (toPlain leaves them alone); text dates work too.
export type CompanyVerificationView = Omit<CompanyVerification, "bizfile"> & { bizfile: { at: Date | string } | null };

export interface CompanyVerificationText {
  /** Shown in the header line: a status with its source and date, "Not verified", or "Not checked". */
  badge: string;
  /** Hover text saying where the details came from and when. */
  tooltip: string;
  /** The company profile card's subtitle. */
  profileSubtitle: string;
}

// What the company page says about where its details came from. A source is named only when data backs it: an ACRA record
// with the company's UEN (with ACRA's own status), or a BizFile saved to the company. With neither it says "Not verified";
// when a source could not be read for lack of permission it says "Not checked" instead.
export function companyVerificationText(status: string, verification: CompanyVerificationView): CompanyVerificationText {
  const { acra, bizfile, checked } = verification;
  const ours = humanizeEnum(status);
  const acraDate = acra ? dateText(acra.dataAsOf) : "";
  const bizfileDate = bizfile ? dateText(bizfile.at) : "";
  const acraStatus = acra ? humanizeEnum(acra.entityStatus) : ""  // ACRA words such as "Struck Off" become "Struck off";
  const notes: string[] = [];
  if (acra) {
    notes.push("ACRA record found: " + acraStatus + ", data as of " + acraDate + ".");
    if (acraStatus.toLowerCase() !== ours.toLowerCase()) notes.push("Oakportal has this company as " + ours.toLowerCase() + ".");
  }
  if (bizfile) notes.push("Profile read from a BizFile saved on " + bizfileDate + ".");
  const unchecked = !checked.acra || !checked.bizfile;
  if (!acra && !bizfile) {
    return unchecked
      ? { badge: "Not checked", tooltip: "Not checked: you cannot read ACRA records or imported BizFiles.", profileSubtitle: "Not checked" }
      : { badge: "Not verified", tooltip: verification.acraEmpty ? "Oakportal holds no ACRA data yet" : "Not verified: there is no ACRA record or BizFile import for this company yet.", profileSubtitle: "Not verified" };
  }
  const badge = acra ? acraStatus + " on ACRA, data as of " + acraDate : ours + " per BizFile, " + bizfileDate;
  const profileSubtitle = bizfile ? "From BizFile, " + bizfileDate : "From ACRA, data as of " + acraDate;
  return { badge, tooltip: notes.join(" "), profileSubtitle };
}
