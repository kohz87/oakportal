import { ButtonLink, KeyValue, ListRow, Pill } from "@/components/ui";
import type { listRuleImpact } from "@/server/rules/list-rule-impact";
import { formatDate } from "@/lib/time/format";
import type { getRule } from "@/server/rules/get-rule";
import { describeApplicability } from "../_lib/describe-applicability";
import { describeBusinessDay } from "../_lib/describe-business-day";
import { describeRecurrence } from "../_lib/describe-recurrence";
import { recurrenceDraftOf } from "../_lib/recurrence-draft-of";
import type { RuleListRow } from "../_lib/rule-list-row";
import { toImpactRows } from "../_lib/to-impact-rows";
import { PreviewImpactButton } from "./PreviewImpactButton";
import { PublishRuleButton } from "./PublishRuleButton";

export interface RuleDetailProps {
  row: RuleListRow;
  view: Awaited<ReturnType<typeof getRule>>;
  /** The open deadlines a change would recalculate; null when the person cannot read deadlines. */
  impact: Awaited<ReturnType<typeof listRuleImpact>> | null;
}

// The right card of Deadline rules (mockup): name, Edit and Preview impact (a dialog of the open deadlines it would recalculate), the facts, the revision history and
// Publish changes. Editing and the date preview live on the rule's own page.
export function RuleDetail({ row, view, impact }: RuleDetailProps) {
  const { rule, draft, current, versions } = view;
  const shown = draft ?? current;
  const nextVersion = Math.max(0, ...versions.filter((version) => version.state === "PUBLISHED").map((version) => version.version)) + 1;
  return (
    <section className="card grow">
      <div className="card-h">
        <h2>{rule.name}</h2>
        <span className="acts">
          <ButtonLink size="sm" href={"/setup/rules/" + rule.id}>
            Edit
          </ButtonLink>
          {impact ? (
            <PreviewImpactButton
              ruleName={rule.name}
              rows={toImpactRows(impact.rows, rule.code)}
              openCount={impact.openCount}
              closedCount={impact.closedCount}
            />
          ) : (
            <ButtonLink size="sm" href={"/setup/rules/" + rule.id}>
              Preview impact
            </ButtonLink>
          )}
        </span>
      </div>
      <KeyValue
        pairs={[
          ["Authority", row.authority],
          ["Due date", row.plainRule],
          ["How often", describeRecurrence(recurrenceDraftOf(shown?.recurrence))],
          ["Applies to", describeApplicability(shown?.applicability)],
          ["Business-day adjustment", describeBusinessDay(shown?.milestones ?? [])],
        ]}
      />
      <h3>Revision history</h3>
      <div className="list">
        {versions.map((version) => {
          const isDraft = version.state === "DRAFT";
          return (
            <ListRow
              key={version.id}
              title={isDraft ? "Draft" : "Published v" + version.version}
              subtitle={version.publishedAt ? formatDate(version.publishedAt) : "Not published yet"}
              right={isDraft ? <Pill tone="amber">Draft</Pill> : undefined}
            />
          );
        })}
      </div>
      {draft ? (
        <div className="acts">
          <PublishRuleButton ruleId={rule.id} ruleName={rule.name} draftRevision={draft.draftRevision} nextVersion={nextVersion} />
        </div>
      ) : null}
    </section>
  );
}
