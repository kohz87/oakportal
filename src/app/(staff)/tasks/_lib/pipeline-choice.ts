// The pipeline choices Create task offers, and the one it starts on. Both entry points (the Tasks list and a company's page) build the same ones.
export interface PipelineChoice {
  /** The live version id. */
  value: string;
  /** "Name · version N", plus "· created <date>" for same-named copies. */
  label: string;
  /** Its stages in order. */
  stages: { name: string; actionType: string }[];
}

export interface PipelineChoices {
  choices: PipelineChoice[];
  /** The version id to preselect; "" when there is no choice. */
  defaultId: string;
}
