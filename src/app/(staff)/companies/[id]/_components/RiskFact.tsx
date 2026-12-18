import Link from "next/link";
import { Icon } from "@/components/ui";
import { riskAssessmentText } from "@/lib/labels/risk-assessment-text";

export interface RiskFactProps {
  companyId: string;
  riskRating: string;
}

// The Risk assessment fact: the rating in bold, with a chevron to the Screening tab where it is set.
export function RiskFact({ companyId, riskRating }: RiskFactProps) {
  const text = riskAssessmentText(riskRating);
  return (
    <Link href={"/companies/" + companyId + "?tab=screening"} className="co-fact-link" aria-label={"Risk assessment: " + text + ". Open Screening to change it."}>
      <b>{text}</b>
      <Icon name="chevron" size={16} />
    </Link>
  );
}
