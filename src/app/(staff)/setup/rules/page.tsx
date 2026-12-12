import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { EmptyState, PageHead } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { PermissionError } from "@/lib/errors";
import { firstParam } from "@/lib/url/first-param";
import { hasPermission } from "@/lib/permissions/has-permission";
import { getRule } from "@/server/rules/get-rule";
import { listRuleImpact } from "@/server/rules/list-rule-impact";
import { listRulePresets } from "@/server/rules/list-rule-presets";
import { listRules } from "@/server/rules/list-rules";
import { NewRuleButton } from "./_components/NewRuleButton";
import { RuleDetail } from "./_components/RuleDetail";
import { RuleList } from "./_components/RuleList";
import { plainRuleOf } from "./_lib/plain-rule-of";
import { ruleAuthority } from "./_lib/rule-authority";
import { toPresetSummaries } from "./_lib/to-preset-summaries";

export const metadata: Metadata = { title: "Deadline rules · Oakportal" };

// Deadline rules: the rule list on the left, the picked rule on the right (?rule=id), and a page per rule for drafts.
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const picked = firstParam((await searchParams).rule);
  let ctx: Awaited<ReturnType<typeof requireCtx>>;
  try {
    ctx = await requireCtx();
  } catch (err) {
    if (err instanceof PermissionError) redirect("/login");
    throw err;
  }
  try {
    const [rules, presets] = await Promise.all([listRules(ctx), listRulePresets(ctx)]);
    const summaries = toPresetSummaries(presets);
    const rows = rules.map((rule) => ({
      id: rule.id,
      code: rule.code,
      name: rule.name,
      authority: ruleAuthority(rule.code, summaries),
      plainRule: plainRuleOf(rule.code, summaries, rule.milestones),
      currentVersion: rule.currentVersion,
      hasDraft: rule.hasDraft,
    }));
    const draftCodes = rows.filter((row) => row.hasDraft).map((row) => row.code);
    const selected = rows.find((row) => row.id === picked) ?? rows[0];
    const view = selected ? await getRule(ctx, { ruleId: selected.id }) : null;
    const impact = selected && (await hasPermission(ctx, "deadlines", "read")) ? await listRuleImpact(ctx, { ruleId: selected.id }) : null;
    return (
      <>
        <PageHead
          title="Deadline rules"
          subtitle="How each deadline is calculated; preview the effect before publishing"
          actions={
            <>
              <NewRuleButton label="Add IRAS rule" primary={false} presets={summaries.filter((preset) => preset.authority === "IRAS")} draftCodes={draftCodes} />
              <NewRuleButton label="Add ACRA rule" primary={false} presets={summaries.filter((preset) => preset.authority === "ACRA")} draftCodes={draftCodes} />
              <NewRuleButton presets={summaries} draftCodes={draftCodes} />
            </>
          }
        />
        {selected && view ? (
          <div className="row">
            <RuleList rows={rows} selectedId={selected.id} />
            <RuleDetail row={selected} view={view} impact={impact} />
          </div>
        ) : (
          <EmptyState title="No deadline rules yet" description="Add one from scratch or from a reviewed preset." />
        )}
      </>
    );
  } catch (err) {
    if (err instanceof PermissionError) {
      return (
        <>
          <PageHead title="Deadline rules" />
          <EmptyState title="You cannot view deadline rules." />
        </>
      );
    }
    throw err;
  }
}
