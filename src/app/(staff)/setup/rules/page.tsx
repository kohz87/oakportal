import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { EmptyState, PageHead } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { PermissionError } from "@/lib/errors";
import { listRulePresets } from "@/server/rules/list-rule-presets";
import { listRules } from "@/server/rules/list-rules";
import { NewRuleButton } from "./_components/NewRuleButton";
import { RulesTable } from "./_components/RulesTable";
import { ruleAuthority } from "./_lib/rule-authority";
import { toPresetSummaries } from "./_lib/to-preset-summaries";

export const metadata: Metadata = { title: "Deadline rules · Oakportal" };

// Deadline rules: one row per rule, an Add deadline rule dialog, and a page per rule for versions and drafts.
export default async function Page() {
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
      currentVersion: rule.currentVersion,
      hasDraft: rule.hasDraft,
    }));
    return (
      <>
        <PageHead
          breadcrumb="Setup · Services"
          title="Deadline rules"
          subtitle="How each deadline is calculated; preview the effect before publishing"
          actions={<NewRuleButton presets={summaries} draftCodes={rows.filter((row) => row.hasDraft).map((row) => row.code)} />}
        />
        <RulesTable rows={rows} />
      </>
    );
  } catch (err) {
    if (err instanceof PermissionError) {
      return (
        <>
          <PageHead breadcrumb="Setup · Services" title="Deadline rules" />
          <EmptyState title="You cannot view deadline rules." />
        </>
      );
    }
    throw err;
  }
}
