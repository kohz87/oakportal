import type { StageActionType } from "../../../src/server/pipelines/stage-action-config";

export type PipelineStageSeed = { name: string; actionType: StageActionType; checklist?: string[] };
export type PipelineSeed = { name: string; description: string; publishTwice: boolean; stages: PipelineStageSeed[] };

// Client Onboarding comes from the mockup (version 2). Annual compliance is made up for the Form C task.
export const PIPELINE_SEEDS: PipelineSeed[] = [
  {
    name: "Client Onboarding",
    description: "Set up a new client: company profile, resolution, contract and e-signing.",
    publishTwice: true,
    stages: [
      { name: "Company Profile", actionType: "COMPANY_PROFILE", checklist: ["Confirm UEN", "Check officers against BizFile"] },
      { name: "Generate Resolution", actionType: "MANUAL" },
      { name: "Generate Contract", actionType: "MANUAL" },
      { name: "E-signing", actionType: "MANUAL" },
    ],
  },
  {
    name: "Annual compliance",
    description: "Prepare, review and file the yearly returns for a client.",
    publishTwice: false,
    stages: [
      { name: "Prepare figures", actionType: "MANUAL" },
      { name: "Director review", actionType: "MANUAL" },
      { name: "File return", actionType: "MANUAL" },
    ],
  },
];
