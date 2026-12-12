import Link from "next/link";
import { Pill } from "@/components/ui";
import { deadlineNextAction } from "@/lib/deadlines/deadline-next-action";
import { CHECK_DEADLINE_HINT } from "../_lib/check-deadline-hint";

export interface DeadlineNextActionNoteProps {
  companyId: string;
  isOpen: boolean;
  periodProvisional?: boolean | null;
  filingStatusUnconfirmed?: boolean | null;
  filingResponsibility: string | null;
  /** The deadlines list to return to from the company page. */
  backHref: string;
}

// The drawer's explanation of an open deadline that is not a plain filing: the period to check, the status to record, or the firm that files it.
// Each note shows on its own; nothing shows for a closed deadline or a plain one.
export function DeadlineNextActionNote({ companyId, isOpen, periodProvisional, filingStatusUnconfirmed, filingResponsibility, backHref }: DeadlineNextActionNoteProps) {
  if (!isOpen) return null;
  const filer = deadlineNextAction({ filingResponsibility });
  const external = filer.kind === "monitor_external" ? filer.hint : null;
  if (periodProvisional !== true && filingStatusUnconfirmed !== true && external === null) return null;
  return (
    <>
      {periodProvisional === true ? (
        <p className="foot-note">
          <Pill tone="amber" title={CHECK_DEADLINE_HINT}>Check this deadline</Pill> Either its financial period is not confirmed yet, or the deadline no longer matches the current year end of the company but was kept because work had started on it. Check the financial periods first, then record the filing, waive the deadline or keep it. <Link href={"/companies/" + companyId + "?tab=services&back=" + encodeURIComponent(backHref) + "#financial-periods"}>Open financial periods</Link>
        </p>
      ) : null}
      {filingStatusUnconfirmed === true ? (
        <p className="foot-note">
          <Pill tone="amber">{deadlineNextAction({ filingStatusUnconfirmed: true }).label}</Pill> Nobody has recorded whether this was filed. If it was, record the filing with its proof. If it does not apply, waive it with a reason.
        </p>
      ) : null}
      {external !== null ? <p className="foot-note">{external}</p> : null}
    </>
  );
}
