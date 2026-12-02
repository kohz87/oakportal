import Link from "next/link";
import { Button } from "@/components/ui";

// Shown instead of the new-agreement form when the client has no current officers: an agreement needs at least one signer, so the form
// would only be filled in and then refused. Says what to do first, with a way to do it.
export function NoOfficersNotice({ companyId, canAddOfficer, onCancel }: { companyId: string; canAddOfficer: boolean; onCancel?: () => void }) {
  return (
    <div className="stack" role="status">
      <p>
        <b>This company has no current officers.</b> An agreement needs at least one signer, so an officer has to be added first.{" "}
        {canAddOfficer ? (
          <>
            <Link href={"/companies/" + companyId + "?tab=profile"}>Add an officer on the company profile</Link>, then start the agreement again.
          </>
        ) : (
          "Ask someone who can edit this company to add one, then start the agreement again."
        )}
      </p>
      {onCancel ? (
        <div className="acts end">
          <Button onClick={onCancel}>Close</Button>
        </div>
      ) : null}
    </div>
  );
}
