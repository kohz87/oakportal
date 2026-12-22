// The names a step's sentence may use for what its settings hold as ids. Pure types, shared by the builder and the dry run.
export interface StepNames {
  templates?: readonly { id: string; name: string }[];
  pipelines?: readonly { id: string; name: string }[];
}
