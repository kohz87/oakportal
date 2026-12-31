import { HandToScoreSlot } from "@/components/score/HandToScoreSlot";
import { ButtonLink } from "@/components/ui";

// The items of the client header's "…" menu: Hand to Score (when it is on for this person) and the Sentroweb check, which is run on the Screening tab.
export function CompanyHeadMenuItems({ companyId }: { companyId: string }) {
  return (
    <>
      <HandToScoreSlot kind="HAND_COMPANY" resource="companies" resourceId={companyId} />
      <ButtonLink href={"/companies/" + companyId + "?tab=screening"}>Sentroweb check</ButtonLink>
    </>
  );
}
