import { Icon, Pill } from "@/components/ui";
import { HandToScoreSlot } from "@/components/score/HandToScoreSlot";
import { ScoreWorkingSlot } from "@/components/score/ScoreWorkingSlot";
import { formatDateTime } from "@/lib/time/format-date-time";
import type { CompanyChoice } from "@/server/companies/list-company-options";
import { intakeKindLabel } from "@/server/intake/intake-kind-label";
import { intakeKindTone } from "@/server/intake/intake-kind-tone";
import type { IntakeItemView } from "@/server/intake/get-intake-item";
import { isAgentWriteField } from "@/server/intake/is-agent-write-field";
import { intakeTargetLabel } from "../_lib/intake-target-label";
import { IntakeAgentActions } from "./IntakeAgentActions";
import { IntakeFieldRow } from "./IntakeFieldRow";
import { IntakeLinkRecord } from "./IntakeLinkRecord";
import { IntakeProposalLines } from "./IntakeProposalLines";
import { IntakeProposalActions } from "./IntakeProposalActions";

export interface IntakeDetailProps {
  item: IntakeItemView | null;
  // The first companies by name, for Link to a record; null when the person may not read companies.
  companies?: CompanyChoice[] | null;
  // Whether the person may read contacts, for Link to a record.
  canSearchContacts?: boolean;
  // Whether the person may create companies; "Create company" is refused with a reason when they may not.
  canCreateCompany?: boolean;
}

// The selected item: where it came from, what it would change, and the decision for each change.
export function IntakeDetail({ item, companies = null, canSearchContacts = false, canCreateCompany = false }: IntakeDetailProps) {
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
  // Undecided plain data changes count as accepted while the item is open; agent changes count only once a person accepts them.
  const fromBizfile = item.kind === "BIZFILE";
  const startsAccepted = (field: IntakeItemView["fields"][number]) => field.decision === "ACCEPTED" || (open && field.decision === "PENDING" && !isAgentWriteField(field.fieldKey, fromBizfile));
  // What an automation filled in is done already, so it is not counted among the changes to decide.
  const toDecide = item.fields.filter((field) => !field.filledByAutomation);
  const accepted = toDecide.filter(startsAccepted).length;
  const needDecision = open ? item.fields.filter((field) => field.decision === "PENDING" && isAgentWriteField(field.fieldKey, fromBizfile)).length : 0;
  return (
    <section className="card grow intake-detail">
      <span className="intake-row-top">
        <Pill tone={intakeKindTone(item.kind)}>{intakeKindLabel(item.kind, item.sourceName)}</Pill>
        {item.linkedByAutomation ? <Pill tone={intakeKindTone("AUTOMATION")}>{intakeKindLabel("AUTOMATION", item.linkedByAutomation)}</Pill> : null}
        <Pill tone="grey">{intakeTargetLabel(item)}</Pill>
        {open && (item.needsCompany || item.needsContact) && (companies || canSearchContacts) ? (
          <IntakeLinkRecord
            key={item.id + (item.companyId ?? "") + (item.contactId ?? "")}
            proposalId={item.id}
            company={item.companyId ? { id: item.companyId, name: item.companyName ?? "" } : null}
            contact={item.contactId ? { id: item.contactId, name: item.contactName ?? "" } : null}
            companies={companies}
            canSearchContacts={canSearchContacts}
          />
        ) : null}
      </span>
      <h2 className="intake-title">{item.title}</h2>
      {open ? <HandToScoreSlot kind="INTAKE_ITEM" resource="intake" resourceId={item.id} /> : null}
      <ScoreWorkingSlot resource="intake" resourceId={item.id} />
      <span className="s">
        {item.sourceName}
        {item.about ? " · " + item.about.text : item.companyName ? " · " + item.companyName : ""} · {formatDateTime(item.createdAt)}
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
              <IntakeFieldRow key={field.id} field={field} open={open} fromBizfile={fromBizfile} canEdit={canCreateCompany} />
            ))}
          </div>
          <IntakeProposalLines lines={item.lines} title="About this proposal" />
          {open ? (
            <div className="tools">
              <IntakeProposalActions
                key={item.id}
                proposalId={item.id}
                acceptedCount={accepted}
                total={toDecide.length}
                needDecision={needDecision}
                canCreateCompany={canCreateCompany}
                createsCompany={fromBizfile && item.fields.some((field) => field.fieldKey.startsWith("newCompany."))}
                fieldIds={item.fields.map((field) => field.id)}
              />
            </div>
          ) : (
            <span className="foot-note">{item.note ?? "This item was already decided."}</span>
          )}
        </>
      ) : (
        <>
          <IntakeProposalLines lines={item.kind === "AGENT" ? item.lines : item.summary.map((line) => ({ label: line.label, parts: [{ text: line.value, href: null }] }))} />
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
