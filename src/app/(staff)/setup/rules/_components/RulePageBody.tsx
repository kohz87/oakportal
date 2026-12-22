import Link from "next/link";
import { codeLabel } from "@/lib/labels/code-label";
import { Card, EmptyState, PageHead } from "@/components/ui";
import type { getRule } from "@/server/rules/get-rule";
import { describeApplicability } from "../_lib/describe-applicability";
import { describeRecurrence } from "../_lib/describe-recurrence";
import { plainRuleOf } from "../_lib/plain-rule-of";
import { recurrenceDraftOf } from "../_lib/recurrence-draft-of";
import { ruleAuthority, type PresetSummary } from "../_lib/rule-authority";
import { CurrentMilestonesCard } from "./CurrentMilestonesCard";
import { DraftEditor } from "./DraftEditor";
import { PreviewDatesCard } from "./PreviewDatesCard";
import { PublishRuleButton } from "./PublishRuleButton";
import { RuleSummaryCard } from "./RuleSummaryCard";
import { StartDraftButton } from "./StartDraftButton";
import { VersionHistoryCard } from "./VersionHistoryCard";

export interface RulePageBodyProps {
  view: Awaited<ReturnType<typeof getRule>>;
  presets: PresetSummary[];
}

// The rule page: summary and history beside the draft (or the published milestones), then Preview dates.
export function RulePageBody({ view, presets }: RulePageBodyProps) {
  const { rule, draft, current, versions } = view;
  const authority = ruleAuthority(rule.code, presets);
  const plainRule = plainRuleOf(rule.code, presets, (current ?? draft)?.milestones ?? []);
  const shown = current ?? draft;
  const nextVersion = Math.max(0, ...versions.filter((version) => version.state === "PUBLISHED").map((version) => version.version)) + 1;
  const versionLabel = draft
    ? "Previewing the saved draft"
    : current
      ? "Previewing version " + current.version
      : "No version to preview";
  return (
    <>
      <PageHead
        back="/setup/rules"
        breadcrumb={<Link href="/setup/rules">Deadline rules</Link>}
        title={rule.name}
        subtitle={codeLabel(rule.code) + " · " + authority}
        actions={
          draft ? (
            <PublishRuleButton ruleId={rule.id} ruleName={rule.name} draftRevision={draft.draftRevision} nextVersion={nextVersion} />
          ) : null
        }
      />
      <div className="row">
        <div className="side-col rule-side">
          <RuleSummaryCard
            authority={authority}
            recurrenceLabel={describeRecurrence(recurrenceDraftOf(shown?.recurrence))}
            appliesTo={describeApplicability(shown?.applicability)}
            plainRule={plainRule}
            currentVersion={current?.version ?? null}
          />
          <VersionHistoryCard versions={versions} />
        </div>
        <div className="rule-main">
          {draft ? (
            <Card title="Draft" subtitle={current ? "Based on version " + current.version : "First version"}>
              <DraftEditor
                key={draft.id}
                ruleId={rule.id}
                code={rule.code}
                name={rule.name}
                description={rule.description ?? ""}
                draftRevision={draft.draftRevision}
                recurrence={draft.recurrence}
                applicability={draft.applicability}
                parameters={draft.parameters}
                milestones={draft.milestones}
              />
            </Card>
          ) : (
            <Card
              title="Current version"
              subtitle={current ? "Version " + current.version : "Not published yet"}
              actions={<StartDraftButton ruleId={rule.id} />}
            >
              {current ? <CurrentMilestonesCard milestones={current.milestones} /> : <EmptyState title="Nothing to show yet." />}
            </Card>
          )}
        </div>
      </div>
      <PreviewDatesCard ruleId={rule.id} versionId={draft?.id ?? current?.id ?? null} versionLabel={versionLabel} />
    </>
  );
}
