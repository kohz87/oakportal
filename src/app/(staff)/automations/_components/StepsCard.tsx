import { Button, Card } from "@/components/ui";
import { ACTION_LABEL } from "@/server/automations/automation-labels";
import type { AutomationTriggerName } from "@/server/automations/automation-kinds";
import type { DraftStep } from "../_lib/draft-state";
import type { StepEdit } from "../_lib/edit-steps";
import { AddStepChips } from "./AddStepChips";
import { AiReviewStepFields } from "./AiReviewStepFields";
import { CompanyUpdateStepFields, type CompanyUpdateRow } from "./CompanyUpdateStepFields";
import { HandToScoreStepFields, type HandToScoreSettings } from "./HandToScoreStepFields";
import { PrepareDocumentStepFields, type PrepareDocumentSettings, type TemplateChoice } from "./PrepareDocumentStepFields";
import { StartTaskStepFields, type StartTaskSettings } from "./StartTaskStepFields";
import { UpdateRecordsStepFields, type AnswerChoice, type UpdateRecordsSettings } from "./UpdateRecordsStepFields";

export interface StepsCardProps {
  steps: DraftStep[];
  trigger: AutomationTriggerName;
  // The form questions a company can be read from.
  answerChoices: readonly AnswerChoice[];
  templates: readonly TemplateChoice[];
  pipelines: readonly { id: string; name: string }[];
  readOnly: boolean;
  onEdit: (edit: StepEdit) => void;
}

// The "Then" card: the steps in order, each with its settings and move and remove buttons, and the chips to add more.
export function StepsCard({ steps, trigger, answerChoices, templates, pipelines, readOnly, onEdit }: StepsCardProps) {
  return (
    <Card title="Then" subtitle="Steps run in this order. Each one waits for the one before to finish.">
      <div className="stack">
        {steps.length === 0 ? <p className="foot-note">No steps yet. Add one below.</p> : null}
        {steps.map((step, index) => (
          <div key={index} className="stack">
            <div className="row-center">
              <b>
                {index + 1}. {ACTION_LABEL[step.actionType]}
              </b>
              {readOnly ? null : (
                <>
                  <Button size="sm" variant="ghost" aria-label={"Move " + ACTION_LABEL[step.actionType] + " up"} disabled={index === 0} onClick={() => onEdit({ kind: "move", index, by: -1 })}>
                    Up
                  </Button>
                  <Button size="sm" variant="ghost" aria-label={"Move " + ACTION_LABEL[step.actionType] + " down"} disabled={index === steps.length - 1} onClick={() => onEdit({ kind: "move", index, by: 1 })}>
                    Down
                  </Button>
                  <Button size="sm" variant="ghost" aria-label={"Remove " + ACTION_LABEL[step.actionType]} onClick={() => onEdit({ kind: "remove", index })}>
                    Remove
                  </Button>
                </>
              )}
            </div>
            {step.actionType === "AI_REVIEW" ? (
              <AiReviewStepFields
                customContext={String(step.config.customContext ?? "")}
                includeAttachmentNames={step.config.includeAttachmentNames !== false}
                readOnly={readOnly}
                onChange={(patch) => onEdit({ kind: "setConfig", index, config: { ...step.config, ...patch } })}
              />
            ) : null}
            {step.actionType === "UPDATE_RECORDS_FROM_RESPONSE" ? (
              <UpdateRecordsStepFields
                settings={{ contactMatch: "email", proposeNewContact: false, companyFrom: "draft", autoApply: "off", ...(step.config as Partial<UpdateRecordsSettings>) }}
                answerChoices={answerChoices}
                readOnly={readOnly}
                onChange={(patch) => onEdit({ kind: "setConfig", index, config: { ...step.config, ...patch } })}
              />
            ) : null}
            {step.actionType === "PROPOSE_COMPANY_UPDATE" ? (
              <CompanyUpdateStepFields
                rows={(step.config.fields as CompanyUpdateRow[] | undefined) ?? []}
                autoApply={step.config.autoApply === "fill_blank" ? "fill_blank" : "off"}
                readOnly={readOnly}
                onRowsChange={(fields) => onEdit({ kind: "setConfig", index, config: { ...step.config, fields } })}
                onAutoApplyChange={(autoApply) => onEdit({ kind: "setConfig", index, config: { ...step.config, autoApply } })}
              />
            ) : null}
            {step.actionType === "PREPARE_DOCUMENT" ? (
              <PrepareDocumentStepFields
                settings={{ templateIds: [], values: {}, ...(step.config as Partial<PrepareDocumentSettings>) }}
                templates={templates}
                answerChoices={trigger === "FORM_SUBMITTED" ? answerChoices : []}
                readOnly={readOnly}
                onChange={(patch) => onEdit({ kind: "setConfig", index, config: { ...step.config, ...patch } })}
              />
            ) : null}
            {step.actionType === "START_TASK" ? (
              <StartTaskStepFields
                settings={{ pipelineId: "", titleTemplate: "", dueInDays: null, priority: "MEDIUM", ...(step.config as Partial<StartTaskSettings>) }}
                pipelines={pipelines}
                answerChoices={trigger === "FORM_SUBMITTED" ? answerChoices : []}
                readOnly={readOnly}
                onChange={(patch) => onEdit({ kind: "setConfig", index, config: { ...step.config, ...patch } })}
              />
            ) : null}
            {step.actionType === "HAND_TO_SCORE" ? (
              <HandToScoreStepFields
                settings={{ what: "", instruction: "", ...(step.config as Partial<HandToScoreSettings>) }}
                trigger={trigger}
                taskSteps={steps.slice(0, index).flatMap((earlier, position) => (earlier.actionType === "START_TASK" ? [{ number: position + 1, name: ACTION_LABEL.START_TASK }] : []))}
                readOnly={readOnly}
                onChange={(patch) => onEdit({ kind: "setConfig", index, config: { ...step.config, ...patch } })}
              />
            ) : null}
          </div>
        ))}
        {readOnly ? null : (
          <AddStepChips trigger={trigger} present={steps.map((step) => step.actionType)} onAdd={(actionType) => onEdit({ kind: "add", actionType })} />
        )}
      </div>
    </Card>
  );
}
