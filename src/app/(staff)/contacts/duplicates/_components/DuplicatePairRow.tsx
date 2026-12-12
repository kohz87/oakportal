import Link from "next/link";
import type { DuplicatePairView } from "@/server/contacts/list-duplicate-pairs";
import { describeDuplicateReasons } from "../_lib/describe-duplicate-reasons";
import { describeMasterReason } from "../_lib/describe-master-reason";
import { MergePairButton } from "./MergePairButton";
import { NotSamePersonForm } from "./NotSamePersonForm";

export interface DuplicatePairRowProps {
  pair: DuplicatePairView;
  /** Merging needs permission to delete contacts; without it only Not a duplicate is offered. */
  canMerge: boolean;
}

// One possible duplicate. The left record is the one that stays if the pair is merged (more company links, then the older record).
export function DuplicatePairRow({ pair, canMerge }: DuplicatePairRowProps) {
  const idLine = [pair.leftIdNumberMasked, pair.rightIdNumberMasked]
    .map((mask) => mask ?? "No ID number")
    .join(" / ");
  return (
    <div className="li dup-row">
      <span className="a">
        <b>
          <Link href={"/contacts/" + pair.leftContactId}>{pair.leftName}</Link> and{" "}
          <Link href={"/contacts/" + pair.rightContactId}>{pair.rightName}</Link>
        </b>
        <span>{describeDuplicateReasons(pair.reasons)}</span>
        <span>{idLine}</span>
      </span>
      <div className="acts">
        <NotSamePersonForm contactId={pair.leftContactId} candidateId={pair.rightContactId} />
        {canMerge ? (
          <MergePairButton
            masterContactId={pair.leftContactId}
            masterName={pair.leftName}
            sourceContactId={pair.rightContactId}
            sourceName={pair.rightName}
            matchingReasons={pair.reasons}
            keepReason={describeMasterReason(pair.leftStaysBecause, pair.leftLinkCount, pair.rightLinkCount)}
          />
        ) : null}
      </div>
    </div>
  );
}
