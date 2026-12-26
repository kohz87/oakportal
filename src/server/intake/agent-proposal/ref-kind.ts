// The kinds of record a proposal can name by id, and the words that start the sentence when one cannot be shown.
export const REF_NOUNS = {
  company: "A company",
  contact: "A contact",
  member: "A team member",
  task: "A task",
  deadline: "A deadline",
  envelope: "An envelope",
  document: "A document",
  template: "A template",
  partial: "A section",
  variant: "A service",
  pipelineVersion: "A pipeline",
} as const;

export type RefKind = keyof typeof REF_NOUNS;

export interface ProposalRef {
  kind: RefKind;
  id: string;
}
