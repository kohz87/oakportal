import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { EmptyState } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { NotFoundError, PermissionError } from "@/lib/errors";
import { getRule } from "@/server/rules/get-rule";
import { listRulePresets } from "@/server/rules/list-rule-presets";
import { RulePageBody } from "../_components/RulePageBody";
import { toPresetSummaries } from "../_lib/to-preset-summaries";

export const metadata: Metadata = { title: "Deadline rule · Oakportal" };

// One deadline rule: its summary, version history, the open draft or the published milestones, and Preview dates.
export default async function Page(props: { params: Promise<{ id: string }> }) {
  const { id } = await props.params;
  let ctx: Awaited<ReturnType<typeof requireCtx>>;
  try {
    ctx = await requireCtx();
  } catch (err) {
    if (err instanceof PermissionError) redirect("/login");
    throw err;
  }
  try {
    const [view, presets] = await Promise.all([getRule(ctx, { ruleId: id }), listRulePresets(ctx)]);
    return <RulePageBody view={view} presets={toPresetSummaries(presets)} />;
  } catch (err) {
    if (err instanceof NotFoundError) notFound();
    if (err instanceof PermissionError) return <EmptyState title="You cannot view this rule." />;
    throw err;
  }
}
