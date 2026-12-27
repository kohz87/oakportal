import { RUN_HISTORY_LIMIT } from "./run-history-limit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { maskIdText } from "@/lib/crypto/id-number/mask-id-text";
import { NotFoundError } from "@/lib/errors";
import { hasPermission } from "@/lib/permissions/has-permission";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { ACTION_LABEL } from "./automation-labels";
import type { AutomationActionName } from "./automation-kinds";
import { loadFormSubmissionFacts } from "./facts/load-form-submission-facts";
import { runOutcome, type RunOutcome } from "./run-outcome";
import { runFactsView } from "./run-facts-view";
import { ruleResults } from "./rule-results";
import { parseAutomationConditions } from "./parse-automation-conditions";
import { skipReasonOf } from "./skip-reason-of";
import { runIdSchema } from "./schemas";
import { loadPreparedFrom } from "./load-prepared-from";
import { loadPreparedOpen } from "./load-prepared-open";
import { loadScoreStepLinks, type ScoreStepLink } from "./load-score-step-links";

export interface RunStepView {
  id: string;
  position: number;
  actionType: AutomationActionName;
  actionLabel: string;
  status: string;
  attempts: number;
  // The last error, masked, in plain words as the runner wrote it.
  lastError: string | null;
  resolutionNote: string | null;
  finishedAt: Date | null;
  // "company" when the step waits for a person to choose one.
  needsInput: string | null;
  // What a finished step made: "aiReview", "proposal" (with the intake item's id), "generatedDocument", "task", "scoreJobLink" or "none".
  outputKind: string | null;
  outputRef: string | null;
  // Said when its draft was made from a newer text of the template than the step began with.
  outputFrom: string;
  // What is open in the draft a step prepared, as it is now; empty when nothing is, or it is no draft any more.
  outputOpen: string;
  // For a step that handed a record to Score.
  scoreJob: ScoreStepLink | null;
}

export interface RunDetail {
  id: string;
  automationId: string;
  automationName: string;
  automationArchived: boolean;
  // A paused automation's steps wait until it is turned on again.
  automationPaused: boolean;
  status: string;
  outcome: RunOutcome;
  createdAt: Date;
  finishedAt: Date | null;
  skipReason: string | null;
  event: { id: string; trigger: string; subjectId: string; formId: string | null; formTitle: string | null; actorName: string; occurredAt: Date };
  // The answers, the rules and the response link are left out without forms:read; a new company's details and link without companies:read.
  facts: { label: string; value: string }[];
  rules: { label: string; met: boolean }[];
  responseHref: string | null;
  signingHref: string | null;
  companyHref: string | null;
  // The finalised document a run was triggered by (null otherwise, or without permission to see documents).
  documentHref: string | null;
  canSeeIntake: boolean;
  canSeeDocuments: boolean;
  canSeeTasks: boolean;
  steps: RunStepView[];
  audit: { at: Date; actorName: string; summary: string }[];
}

// One run for its detail page: the event, the facts it matched on (masked), each step with its plain-words error and output, and the audit
// entries for the run, its event and its steps. Reads only; nothing is decrypted.
export async function getAutomationRun(ctx: Ctx, input: unknown): Promise<RunDetail> {
  await requirePermission(ctx, "automations", "read");
  const { runId } = parseOrThrow(runIdSchema, input);
  const scoped = getScopedDb(ctx);
  const run = await scoped.automationRun.findFirst({ where: { id: runId } });
  if (!run) throw new NotFoundError("This run no longer exists.");
  const [automation, event, steps] = await Promise.all([
    scoped.automation.findFirst({ where: { id: run.automationId }, select: { id: true, name: true, status: true, deletedAt: true } }),
    scoped.automationEvent.findFirst({ where: { id: run.eventId } }),
    scoped.automationStepRun.findMany({ where: { runId }, orderBy: { position: "asc" } }),
  ]);
  if (!automation || !event) throw new NotFoundError("This run no longer exists.");
  const form = event.formId ? await scoped.form.findFirst({ where: { id: event.formId }, select: { title: true } }) : null;
  const fields = event.formId ? await scoped.formField.findMany({ where: { formId: event.formId }, select: { key: true, label: true } }) : [];
  // A run for a response names its questions as that response was asked them.
  const asked = event.trigger === "FORM_SUBMITTED" ? await loadFormSubmissionFacts(ctx, event.subjectId) : null;
  const questionLabels = {
    ...Object.fromEntries(fields.map((field) => [field.key, field.label ?? field.key])),
    ...Object.fromEntries(Object.entries(asked?.labels ?? {}).map(([key, label]) => [key.slice("answer.".length), label])),
  };
  const stepIds = steps.map((step) => step.id);
  const audit = await scoped.auditLog.findMany({
    where: { resource: "automations", resourceId: { in: [run.id, event.id, ...stepIds] } },
    orderBy: [{ at: "desc" }, { id: "desc" }],
    take: RUN_HISTORY_LIMIT,
    select: { at: true, actorName: true, summary: true },
  });
  const skipReason = skipReasonOf(run.definition);
  const canSeeResponse = await hasPermission(ctx, "forms", "read");
  const canSeeDocuments = await hasPermission(ctx, "generation", "read");
  const forCompany = event.trigger === "COMPANY_CREATED";
  const canSeeCompany = forCompany && (await hasPermission(ctx, "companies", "read"));
  const canSeeFacts = forCompany ? canSeeCompany : canSeeResponse;
  const scoreLinks = await loadScoreStepLinks(ctx, steps.flatMap((step) => (step.outputKind === "scoreJobLink" && step.outputRef ? [step.outputRef] : [])));
  const drafts = canSeeDocuments ? steps.flatMap((step) => (step.outputKind === "generatedDocument" && step.outputRef ? [step.outputRef] : [])) : [];
  const [prepared, from] = await Promise.all([loadPreparedOpen(ctx, drafts), loadPreparedFrom(ctx, drafts)]);
  // The run keeps the conditions it was matched with, and the facts it matched them on.
  let rules: RunDetail["rules"] = [];
  if (canSeeFacts) {
    try {
      const conditions = parseAutomationConditions((run.definition as { conditions?: unknown } | null)?.conditions);
      rules = ruleResults(conditions, (run.facts ?? {}) as Record<string, unknown>, questionLabels);
    } catch {
      rules = [];
    }
  }
  return {
    id: run.id,
    automationId: automation.id,
    automationName: automation.name,
    automationArchived: automation.deletedAt !== null,
    automationPaused: automation.status === "PAUSED",
    status: run.status,
    outcome: runOutcome(run.status, skipReason),
    createdAt: run.createdAt,
    finishedAt: run.finishedAt,
    skipReason: skipReason ? maskIdText(skipReason) : null,
    event: {
      id: event.id,
      trigger: event.trigger,
      subjectId: event.subjectId,
      formId: event.formId,
      formTitle: form?.title ?? null,
      actorName: event.actorName,
      occurredAt: event.occurredAt,
    },
    facts: canSeeFacts ? runFactsView(run.facts, questionLabels) : [],
    rules,
    responseHref:
      canSeeResponse && event.formId && event.trigger === "FORM_SUBMITTED" ? "/documents/forms/" + event.formId + "/responses/" + event.subjectId : null,
    signingHref: event.trigger === "ENVELOPE_COMPLETED" && (await hasPermission(ctx, "esigning", "read")) ? "/documents/esigning/" + event.subjectId : null,
    documentHref: event.trigger === "DOCUMENT_FINALISED" && canSeeDocuments ? "/documents/generated/" + event.subjectId : null,
    companyHref: canSeeCompany ? "/companies/" + event.subjectId : null,
    canSeeIntake: await hasPermission(ctx, "intake", "read"),
    canSeeDocuments,
    canSeeTasks: await hasPermission(ctx, "tasks", "read"),
    steps: steps.map((step) => ({
      id: step.id,
      position: step.position,
      actionType: step.actionType,
      actionLabel: ACTION_LABEL[step.actionType],
      status: step.status,
      attempts: step.attempts,
      lastError: step.lastError ? maskIdText(step.lastError) : null,
      resolutionNote: step.resolutionNote ? maskIdText(step.resolutionNote) : null,
      finishedAt: step.finishedAt,
      needsInput: step.needsInput,
      outputKind: step.outputKind,
      outputRef: step.outputRef,
      outputFrom: (step.outputRef ? from.get(step.outputRef) : undefined) ?? "",
      outputOpen: (step.outputRef ? prepared.get(step.outputRef) : undefined) ?? "",
      scoreJob: (step.outputRef ? scoreLinks.get(step.outputRef) : undefined) ?? null,
    })),
    audit: audit.map((row) => ({ at: row.at, actorName: row.actorName, summary: maskIdText(row.summary) })),
  };
}
