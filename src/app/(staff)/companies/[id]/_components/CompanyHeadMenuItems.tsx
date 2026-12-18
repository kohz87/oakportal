import { HandToScoreSlot } from "@/components/score/HandToScoreSlot";
import { DeferredControl } from "@/components/ui";

// The items of the client header's "…" menu: Hand to Score (when it is on for this person) and the Sentroweb check, which comes after launch.
export function CompanyHeadMenuItems({ companyId }: { companyId: string }) {
  return (
    <>
      <HandToScoreSlot kind="HAND_COMPANY" resource="companies" resourceId={companyId} />
      <DeferredControl label="Sentroweb check" />
    </>
  );
}
