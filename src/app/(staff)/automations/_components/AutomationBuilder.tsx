"use client";

import { useMemo, useState } from "react";
import { UnsavedChangesGuard } from "@/components/ui";
import type { AutomationActionName, AutomationTriggerName } from "@/server/automations/automation-kinds";
import { COMPANY_CONDITION_FIELDS } from "@/server/automations/company-condition-fields";
import type { RecentResponse } from "@/server/automations/list-recent-responses";
import { applyTriggerPatch } from "../_lib/apply-trigger-patch";
import { draftPayload } from "../_lib/draft-payload";
import { draftSentences } from "../_lib/draft-sentences";
import { editConditions, type ConditionEdit } from "../_lib/edit-conditions";
import { editSteps, type StepEdit } from "../_lib/edit-steps";
import { initialDraft } from "../_lib/initial-draft";
import type { AutomationDraft } from "../_lib/draft-state";
import { ArchiveAutomationButton } from "./ArchiveAutomationButton";
import { ConditionsCard } from "./ConditionsCard";
import { EnableAutomationButton } from "./EnableAutomationButton";
import { PauseAutomationButton } from "./PauseAutomationButton";
import { SaveAutomationButton } from "./SaveAutomationButton";
import { StepsCard } from "./StepsCard";
import { TestOnRecentEvent } from "./TestOnRecentEvent";
import { TriggerCard } from "./TriggerCard";
import { WhatThisWillDo } from "./WhatThisWillDo";
import type { TemplateChoice } from "./PrepareDocumentStepFields";

export interface AutomationBuilderProps {
  automationId: string;
  saved: {
    name: string;
    description: string | null;
    trigger: AutomationTriggerName;
    formId: string | null;
    conditions: unknown;
    steps: { actionType: AutomationActionName; config: unknown }[];
  };
  savedFormTitle: string | null;
  status: string;
  forms: { id: string; title: string }[];
  questions: { key: string; label: string }[];
  // What the document and task steps can choose from.
  templates?: TemplateChoice[];
  pipelines?: { id: string; name: string }[];
  problems: string[];
  responses: RecentResponse[];
  // False without forms:read: no responses are listed, so the test cannot run.
  canSeeResponses: boolean;
  // Questions that hold an ID number: never offered, but a saved condition on one is named.
  idQuestions: { key: string; label: string }[];
  canEdit: boolean;
  canApprove: boolean;
  canArchive: boolean;
}

// The builder: three cards (When, Only if, Then) and the side panel, edited in place while the automation is a draft or paused. Changes are
// kept on screen until Save. Enable, Pause, Test and Archive act on the saved version. The page passes a key that changes on every save,
// so the builder starts again from what the server kept.
export function AutomationBuilder(props: AutomationBuilderProps) {
  const { automationId, saved, status, forms, questions, problems, responses, canEdit, canApprove, canArchive } = props;
  const [draft, setDraft] = useState<AutomationDraft>(() => initialDraft(saved));
  const savedDraft = useMemo(() => initialDraft(saved), [saved]);
  const dirty = draftPayload(draft) !== draftPayload(savedDraft);
  // The questions on screen belong to the saved form.
  const formChanged = draft.formId !== saved.formId;
  const readOnly = !canEdit;
  const formTitle = forms.find((form) => form.id === draft.formId)?.title ?? (draft.formId === saved.formId ? props.savedFormTitle : null);
  const labels = Object.fromEntries(questions.map((question) => [question.key, question.label]));
  const { templates = [], pipelines = [] } = props;
  const sentences = draftSentences(draft, formTitle, labels, { templates, pipelines });
  const isOn = status === "ENABLED";
  // The test is about one form's responses. Conditions check a response's answers or a new company's details.
  const forResponses = draft.trigger === "FORM_SUBMITTED";
  const forCompanies = draft.trigger === "COMPANY_CREATED";
  const answerSubjects = (list: readonly { key: string; label: string }[]) => (formChanged ? [] : list.map((question) => ({ key: "answer." + question.key, label: question.label })));
  const subjects = forCompanies ? COMPANY_CONDITION_FIELDS : answerSubjects(questions);
  return (
    <div className="stack">
      <UnsavedChangesGuard dirty={dirty && canEdit} />
      {readOnly && isOn ? <p className="foot-note">This automation is on. Pause it to change it. Runs already made keep the copy they were made with.</p> : null}
      <TriggerCard
        trigger={draft.trigger}
        formId={draft.formId}
        forms={forms}
        savedFormTitle={draft.formId === saved.formId ? props.savedFormTitle : null}
        readOnly={readOnly}
        onChange={(patch) => setDraft((current) => applyTriggerPatch(current, savedDraft, patch))}
      />
      {formChanged && forResponses ? <p className="foot-note">The form changed, so the conditions were cleared. Save to choose questions from the new form.</p> : null}
      {forResponses || forCompanies ? (
        <ConditionsCard
          conditions={draft.conditions}
          questions={subjects}
          everyWhat={forCompanies ? "new company" : "response"}
          idQuestions={forCompanies ? [] : answerSubjects(props.idQuestions)}
          noQuestionsReason={formChanged ? "Save your changes first" : undefined}
          firstKey={subjects[0]?.key ?? ""}
          readOnly={readOnly}
          onEdit={(edit: ConditionEdit) => setDraft((current) => ({ ...current, conditions: editConditions(current.conditions, edit) }))}
        />
      ) : null}
      <StepsCard
        steps={draft.steps}
        trigger={draft.trigger}
        answerChoices={formChanged ? [] : questions}
        templates={templates}
        pipelines={pipelines}
        readOnly={readOnly}
        onEdit={(edit: StepEdit) => setDraft((current) => ({ ...current, steps: editSteps(current.steps, edit) }))}
      />
      <WhatThisWillDo sentences={sentences} />
      <div className="row-center">
        {canEdit ? (
          <SaveAutomationButton automationId={automationId} payload={draftPayload(draft)} disabled={!dirty} />
        ) : null}
        {status === "ARCHIVED" || !forResponses ? null : <TestOnRecentEvent automationId={automationId} responses={responses} canSeeResponses={props.canSeeResponses} />}
      </div>
      <div className="row-center">
        {canApprove && !isOn ? (
          <EnableAutomationButton automationId={automationId} problems={problems} unsavedReason={dirty ? "Save your changes first." : undefined} />
        ) : null}
        {canApprove && isOn ? <PauseAutomationButton automationId={automationId} /> : null}
        {canArchive ? <ArchiveAutomationButton automationId={automationId} /> : null}
      </div>
    </div>
  );
}
