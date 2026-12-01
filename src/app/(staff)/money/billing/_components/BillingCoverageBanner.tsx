import { ButtonLink } from "@/components/ui";
import { shortCompanyName } from "@/lib/labels/short-company-name";
import type { BillingCoverageBanner as Banner } from "@/server/billing/coverage/list-billing-coverage";

export interface BillingCoverageBannerProps {
  banner: Banner;
}

// The coverage banner above the table: amber while a service has no billing schedule, green once every active
// service is complete and no charge appears more than once.
export function BillingCoverageBanner({ banner }: BillingCoverageBannerProps) {
  if (banner.servicesWithoutSchedule === 0 && banner.servicesNeedingSetup === 0 && banner.duplicateCharges === 0) {
    return (
      <div className="li boxed billing-banner-ok">
        <span className="a">
          <b>Every active service has a complete billing setup</b>
          <span>Checked daily</span>
        </span>
      </div>
    );
  }
  const repeats = banner.duplicateCharges;
  const dupHeadline = repeats + (repeats === 1 ? " charge is duplicated" : " charges are duplicated");
  const dupBody = "Don't bill them until they're fixed. Ask your administrator. Some can't be fixed automatically, for example when one is already billed or the dates or amounts differ.";
  if (banner.servicesWithoutSchedule === 0 && banner.servicesNeedingSetup === 0) {
    return (
      <div className="li boxed billing-banner">
        <span className="a">
          <b>{dupHeadline}</b>
          <span>{dupBody}</span>
        </span>
      </div>
    );
  }
  const count = banner.servicesWithoutSchedule > 0 ? banner.servicesWithoutSchedule : banner.servicesNeedingSetup;
  const headline = banner.servicesWithoutSchedule > 0
    ? count + " active service" + (count === 1 ? " has" : "s have") + " no billing schedule"
    : count + " active service" + (count === 1 ? " needs" : "s need") + " billing setup";
  const names = banner.issues.filter((issue) => issue.severity === "ERROR").slice(0, 6)
    .map((issue) => shortCompanyName(issue.companyName) + " · " + issue.familyName);
  return (
    <div className="li boxed billing-banner">
      <span className="a">
        <b>{headline}</b>
        <span>{names.join("; ")}</span>
        {repeats > 0 ? <span>{dupHeadline + ". " + dupBody}</span> : null}
      </span>
      <ButtonLink href="/services" size="sm">Review</ButtonLink>
    </div>
  );
}
