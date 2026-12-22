import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { maskIdText } from "@/lib/crypto/id-number/mask-id-text";
import { NotFoundError, ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { ACTION_LABEL } from "./automation-labels";
import { evaluateAutomationConditions } from "./run/evaluate-automation-conditions";
import { listStepChoices } from "./list-step-choices";
import { loadAutomation } from "./load-automation";
import { loadFormSubmissionFacts } from "./facts/load-form-submission-facts";
import { parseAutomationConditions } from "./parse-automation-conditions";
import { readAutomationSteps } from "./read-automation-steps";
import { dryRunSchema } from "./schemas";
import { ruleResults } from "./rule-results";
import { whatThisWillDo } from "./what-this-will-do";

export interface DryRunResult {
  conditionsMet: boolean;
  // Why the conditions are not met, in plain words (null when met).
  reason: string | null;
  rules: { label: string; met: boolean }[];
  // The plain list of what would happen, one line per step (or "Nothing would run").
  wouldDo: string[];
  sentences: string[];
  respondent: string;
  submittedAt: string;
}

// Tests a saved automation on one real response, without writing anything: the conditions are checked on that response's answers, and the plain
// list of what would happen is built from the steps. No event, run, step, audit entry or AI call is made. Reads only.
export async function dryRunAutomation(ctx: Ctx, input: unknown): Promise<DryRunResult> {
  await requirePermission(ctx, "automations", "read");
  await requirePermission(ctx, "forms", "read");
  const { automationId, submissionId } = parseOrThrow(dryRunSchema, input);
  const automation = await loadAutomation(ctx, automationId);
  if (automation.formId === null) throw new ValidationError("Choose the form this automation is for first.");
  const facts = await loadFormSubmissionFacts(ctx, submissionId);
  if (!facts) throw new NotFoundError("That response no longer exists.");
  if (facts.formId !== automation.formId) throw new ValidationError("Pick a response to this form.");
  const conditions = parseAutomationConditions(automation.conditions);
  const verdict = evaluateAutomationConditions(automation.conditions, facts.facts, facts.labels);
  const steps = await readAutomationSteps(ctx, automationId);
  const form = await getScopedDb(ctx).form.findFirst({ where: { id: automation.formId }, select: { title: true } });
  const row = await getScopedDb(ctx).formSubmission.findFirst({ where: { id: submissionId }, select: { respondentName: true, submittedAt: true } });
  const questionLabels = Object.fromEntries(Object.entries(facts.labels).map(([key, label]) => [key.slice("answer.".length), label]));
  const wouldDo = verdict.met
    ? steps.map((step) => (step.actionType === "AI_REVIEW" ? "AI review would read this response and write its review on it." : ACTION_LABEL[step.actionType] + " would run."))
    : ["Nothing would run. " + (verdict.reason ?? "The conditions are not met.")];
  return {
    conditionsMet: verdict.met,
    reason: verdict.reason,
    rules: ruleResults(conditions, facts.facts, questionLabels),
    wouldDo: steps.length === 0 && verdict.met ? ["Nothing would run. Add a step first."] : wouldDo,
    sentences: whatThisWillDo({
      names: await listStepChoices(ctx),
      trigger: automation.trigger,
      formTitle: form?.title ?? null,
      conditions,
      questionLabels,
      steps: steps.map((step) => ({ actionType: step.actionType, config: (step.config ?? {}) as Record<string, unknown> })),
    }),
    respondent: row?.respondentName ? maskIdText(row.respondentName) : "No name given",
    submittedAt: (row?.submittedAt ?? new Date()).toISOString(),
  };
}
