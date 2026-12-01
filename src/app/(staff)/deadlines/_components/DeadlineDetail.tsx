import { Card, KeyValue, Pill, type SelectOption } from "@/components/ui";
import type { getDeadline } from "@/server/deadlines/get-deadline";
import { formatDate } from "@/lib/time/format";
import { deadlineNeedsCheck } from "@/lib/deadlines/deadline-needs-check";
import { deadlineStatusView } from "../_lib/deadline-status-view";
import { CHECK_DEADLINE_HINT } from "../_lib/check-deadline-hint";
import { periodLabel } from "../_lib/period-label";
import { responsibilityLabel } from "../_lib/responsibility-label";
import { CloseDeadlineForm } from "./CloseDeadlineForm";
import { DeadlineOwnerForm } from "./DeadlineOwnerForm";
import { DeadlineProof } from "./DeadlineProof";
import { DeadlineResponsibilityForm } from "./DeadlineResponsibilityForm";
import { FoldPanel } from "../../_shared/FoldPanel";
import { ReopenDeadlineForm } from "./ReopenDeadlineForm";
import { WaiveDeadlineForm } from "./WaiveDeadlineForm";

export type DeadlineDetailRow = Awaited<ReturnType<typeof getDeadline>>;

// The drawer body: the deadline's facts, its proof once closed, and the forms that change it.
export function DeadlineDetail({ detail, owners }: { detail: DeadlineDetailRow; owners: SelectOption[] }) {
  const view = deadlineStatusView(detail.status, detail.timing, deadlineNeedsCheck(detail));
  const isOpen = detail.status === "OPEN";
  const isClosed = detail.status === "COMPLETED" || detail.status === "WAIVED";
  const responsibility = responsibilityLabel(detail.filingResponsibility);
  return (
    <>
      <div className="stack drawer-title">
        <span className="crumb">{detail.companyName ?? "Unknown client"}</span>
        <h2>{detail.ruleName ?? detail.milestoneKey}</h2>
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
      {detail.periodProvisional ? (
        <p className="foot-note">
          <Pill tone="amber" title={CHECK_DEADLINE_HINT}>Check this deadline</Pill> Either its financial period is not confirmed yet, or the deadline no longer matches the current year end of the company but was kept because work had started on it. Check the financial periods on the company page (Services tab), then mark it as filed, waive it or keep it.
        </p>
      ) : null}
      {isClosed ? <DeadlineProof detail={detail} /> : null}
      {isOpen ? (
        <Card title="Record filing" subtitle="Marking as filed needs a note, a file, or both">
          <FoldPanel label="Mark as filed">
            <CloseDeadlineForm deadlineId={detail.id} />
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
