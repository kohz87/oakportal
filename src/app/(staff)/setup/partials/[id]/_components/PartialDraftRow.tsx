import { ListRow, Pill } from "@/components/ui";
import { formatDateTime } from "@/lib/time/format";
import { discardPartialDraftAction } from "../actions/discard-partial-draft-action";

export interface PartialDraftRowProps {
  partialId: string;
  updatedAt: Date;
}

// The unpublished edit shown beside the published version, with a button to drop it.
export function PartialDraftRow({ partialId, updatedAt }: PartialDraftRowProps) {
  return (
    <ListRow
      title="Unpublished draft"
      subtitle={"Saved " + formatDateTime(updatedAt) + ". Documents still use the published version."}
      right={
        <span className="acts">
          <Pill tone="grey">Draft</Pill>
          <form action={discardPartialDraftAction}>
            <input type="hidden" name="id" value={partialId} />
            <button type="submit" className="btn sm">
              Discard draft
            </button>
          </form>
        </span>
      }
    />
  );
}
