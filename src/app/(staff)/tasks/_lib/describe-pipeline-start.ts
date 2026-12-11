import { countNoun } from "@/lib/labels/count-noun";
import { CALENDAR_WINDOW_DAYS } from "@/server/firm-calendar/calendar-constants";
import { stageTypeLabel } from "../../pipelines/_lib/stage-type-labels";
import type { PipelineChoice } from "./pipeline-choice";

export interface PipelineStartSummary {
  /** "Client details (Form request)", in order, without the type when the name already says it; empty for an ad hoc task. */
  stages: string[];
  startsNow: string;
  sending: string[];
}

// What the first stage does, in plain words. An unknown stage type reads as a manual task.
const FIRST_STAGE_PHRASE: Record<string, string> = {
  MANUAL: "someone on your team does it and marks it done",
  COMPANY_PROFILE: "someone chooses the company record and completes the stage",
  DOCUMENT_GENERATION: "someone generates the documents",
  ESIGNING: "someone prepares and sends the envelope",
  FORM_REQUEST: "someone sends the form from the stage",
  DOCUMENT_REQUEST: "someone sends the document request from the stage",
  APPROVAL: "the approver approves or rejects it",
  CREATE_SERVICE: "someone creates the service from the stage",
  WAIT_UNTIL: "it completes on its own once its date arrives (if its date is counted from the due date, the task needs one)",
  AGENT_STEP: "someone hands it to Score from the stage",
};

const NOTHING_SENT = "Creating the task sends no email, form or request to anyone, and hands nothing to Score.";
const CALENDAR_NOTE = "If the firm calendar is switched on, a task due within the next " + CALENDAR_WINDOW_DAYS + " days is also put on it.";

// Each sentence that names a stage type is said once, when a stage of that type is in the pipeline.
const SENDING_BY_STAGE_TYPE: { actionType: string; sentence: string }[] = [
  { actionType: "FORM_REQUEST", sentence: "A form is emailed to the company's primary contact only when someone sends it from its stage." },
  {
    actionType: "DOCUMENT_REQUEST",
    sentence: "A document request is emailed to the company's primary contacts only when someone sends it from its stage. Reminders then go out automatically every 3 days until everything is received, or the request is cancelled or expires.",
  },
  { actionType: "ESIGNING", sentence: "Signing emails go out only once an envelope is sent from E-signing." },
  { actionType: "AGENT_STEP", sentence: "Score receives the task only when someone hands it over from its stage." },
];

// Describes what Create task starts now and when anything is sent, for the chosen pipeline (or none, for an ad hoc task).
export function describePipelineStart(choice: Pick<PipelineChoice, "stages"> | null): PipelineStartSummary {
  const stages = choice ? choice.stages : [];
  const first = stages[0];
  const startsNow = first
    ? "Starts now: the task with its " + countNoun(stages.length, "stage") + ", none of them run yet. First, " + first.name + ": " + (FIRST_STAGE_PHRASE[first.actionType] ?? FIRST_STAGE_PHRASE.MANUAL) + "."
    : "Starts now: the task only. It has no stages.";
  const types = new Set(stages.map((stage) => stage.actionType));
  const sending = [NOTHING_SENT, ...SENDING_BY_STAGE_TYPE.filter((note) => types.has(note.actionType)).map((note) => note.sentence), CALENDAR_NOTE];
  return {
    stages: stages.map((stage) => {
      const type = stageTypeLabel(stage.actionType);
      return stage.name.trim().toLowerCase() === type.toLowerCase() ? stage.name : stage.name + " (" + type + ")";
    }),
    startsNow,
    sending,
  };
}
