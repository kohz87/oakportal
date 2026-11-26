import { Icon, Pill } from "@/components/ui";
import { formatDateTime } from "@/lib/time/format-date-time";
import { intakeKindLabel } from "@/server/intake/intake-kind-label";
import { intakeKindTone } from "@/server/intake/intake-kind-tone";
import type { IntakeItemView } from "@/server/intake/get-intake-item";
import { resourceLabel } from "../_lib/resource-label";
import { IntakeAgentActions } from "./IntakeAgentActions";
import { IntakeFieldRow } from "./IntakeFieldRow";
import { IntakeProposalActions } from "./IntakeProposalActions";

export interface IntakeDetailProps {
  item: IntakeItemView | null;
}

// The selected item: where it came from, what it would change, and the decision for each change.
export function IntakeDetail({ item }: IntakeDetailProps) {
  if (!item) {
    return (
      <section className="card grow">
        <div className="empty">
          <Icon name="check" size={26} />
          <b>All caught up</b>
          <span>New form answers, BizFiles, emails and agent proposals land here.</span>
        </div>
      </section>
    );
  }
  const open = item.status === "PENDING";
  const accepted = item.fields.filter((field) => field.decision === "ACCEPTED").length;
  const pendingCount = item.fields.filter((field) => field.decision === "PENDING").length;
  return (
    <section className="card grow intake-detail">
      <span className="intake-row-top">
        <Pill tone={intakeKindTone(item.kind)}>{intakeKindLabel(item.kind)}</Pill>
        <Pill tone="grey">{resourceLabel(item.resource)}</Pill>
      </span>
      <h2>{item.title}</h2>
      <span className="s">
        {item.sourceName}
        {item.companyName ? " · " + item.companyName : ""} · {formatDateTime(item.createdAt)}
      </span>
      {item.flags.length > 0 ? (
        <div className="intake-flags">
          {item.flags.map((flag) => (
            <span key={flag} className="intake-flag">
              <Icon name="alert" size={16} />
              {flag}
            </span>
          ))}
        </div>
      ) : null}
      {item.fields.length > 0 ? (
        <>
          <div className="list">
            {item.fields.map((field) => (
              <IntakeFieldRow key={field.id} field={field} open={open} />
            ))}
          </div>
          {open ? (
            <div className="tools">
              <IntakeProposalActions
                key={item.id}
                proposalId={item.id}
                acceptedCount={accepted}
                total={item.fields.length}
                pendingCount={pendingCount}
              />
            </div>
          ) : (
            <span className="foot-note">{item.note ?? "This item was already decided."}</span>
          )}
        </>
      ) : (
        <>
          <div className="list">
            {item.summary.map((line) => (
              <div key={line.label} className="intake-field">
                <b className="intake-field-label">{line.label}</b>
                <span className="intake-incoming">{line.value}</span>
              </div>
            ))}
          </div>
          {open ? (
            <div className="tools">
              <IntakeAgentActions key={item.id} proposalId={item.id} canApprove={item.canApprove} />
            </div>
          ) : (
            <span className="foot-note">{item.note ?? "This item was already decided."}</span>
          )}
        </>
      )}
      <span className="foot-note">Each applied change is saved with its source in the audit log.</span>
    </section>
  );
}
