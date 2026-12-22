import { Card, DrawerHead, KeyValue, Pill, type SelectOption } from "@/components/ui";
import type { getDeadline } from "@/server/deadlines/get-deadline";
import { formatDate } from "@/lib/time/format";
import { deadlineNeedsCheck } from "@/lib/deadlines/deadline-needs-check";
import { deadlineNextAction } from "@/lib/deadlines/deadline-next-action";
import { deadlineStatusView } from "../_lib/deadline-status-view";
import { periodLabel } from "../_lib/period-label";
import { responsibilityLabel } from "../_lib/responsibility-label";
import { CloseDeadlineForm } from "./CloseDeadlineForm";
import { DeadlineNextActionNote } from "./DeadlineNextActionNote";
import { DeadlineOwnerForm } from "./DeadlineOwnerForm";
import { DeadlineProof } from "./DeadlineProof";
import { DeadlineResponsibilityForm } from "./DeadlineResponsibilityForm";
import { FoldPanel } from "../../_shared/FoldPanel";
import { ReopenDeadlineForm } from "./ReopenDeadlineForm";
import { WaiveDeadlineForm } from "./WaiveDeadlineForm";

export type DeadlineDetailRow = Awaited<ReturnType<typeof getDeadline>>;

// The drawer body: the deadline's facts, its proof once closed, and the forms that change it.
export function DeadlineDetail({ detail, owners, backHref }: { detail: DeadlineDetailRow; owners: SelectOption[]; backHref: string }) {
  const view = deadlineStatusView(detail.status, detail.timing, deadlineNeedsCheck(detail));
  const isOpen = detail.status === "OPEN";
  const isClosed = detail.status === "COMPLETED" || detail.status === "WAIVED";
  const responsibility = responsibilityLabel(detail.filingResponsibility);
  // By the filer alone, as the note above does: a period or status still to check does not change who files.
  const confirm = deadlineNextAction({ filingResponsibility: detail.filingResponsibility }).kind === "monitor_external";
  const confirmedFiler = detail.filingResponsibility === "CLIENT" ? "the client" : "the outside firm";
  return (
    <>
      <DrawerHead title={detail.ruleName ?? detail.milestoneKey} />
      <div className="stack drawer-title">
        <span className="crumb">{detail.companyName ?? "Unknown client"}</span>
        <span>
          <Pill tone={view.tone}>{view.label}</Pill>
        </span>
      </div>
      <KeyValue
        pairs={[
          ["Service", detail.serviceName ?? "No service"],
          ["Period", periodLabel(detail.periodKey, detail.yearOfAssessment, detail.ruleCode ?? null) + (detail.periodProvisional ? " (to check)" : "")],
          ["Due", formatDate(new Date(detail.dueDay + "T00:00:00.000Z"))],
          ["Owner", detail.ownerName ?? "Unassigned"],
          ["Filed by", detail.filingProviderName ? responsibility + " · " + detail.filingProviderName : responsibility],
        ]}
      />
      <DeadlineNextActionNote
        companyId={detail.companyId}
        isOpen={isOpen}
        periodProvisional={detail.periodProvisional}
        filingStatusUnconfirmed={detail.filingStatusUnconfirmed}
        filingResponsibility={detail.filingResponsibility}
        backHref={backHref}
      />
      {isClosed ? <DeadlineProof detail={detail} /> : null}
      {isOpen ? (
        <Card
          title={confirm ? "Confirm filed" : "Record filing"}
          subtitle={confirm ? "Add a note, a file, or both. It is recorded as filed by " + confirmedFiler + "." : "Marking as filed needs a note, a file, or both"}
        >
          <FoldPanel label={confirm ? "Confirm filed" : "Mark as filed"}>
            <CloseDeadlineForm deadlineId={detail.id} submitLabel={confirm ? "Confirm filed" : undefined} />
          </FoldPanel>
          <FoldPanel label="Waive with reason">
            <WaiveDeadlineForm deadlineId={detail.id} />
          </FoldPanel>
        </Card>
      ) : null}
      {isClosed ? (
        <Card title="Reopen" subtitle="Puts the deadline back to open and clears its proof">
          <ReopenDeadlineForm deadlineId={detail.id} />
        </Card>
      ) : null}
      <Card title="Owner" subtitle="Who follows this deadline">
        <DeadlineOwnerForm
          deadlineId={detail.id}
          ownerUserId={detail.monitoringOwnerId ?? null}
          options={[{ value: "", label: "Unassigned" }, ...owners]}
        />
      </Card>
      <Card title="Who files" subtitle="Our firm, the client, or an external provider">
        <DeadlineResponsibilityForm
          deadlineId={detail.id}
          filingResponsibility={detail.filingResponsibility}
          filingProviderName={detail.filingProviderName}
        />
      </Card>
    </>
  );
}
