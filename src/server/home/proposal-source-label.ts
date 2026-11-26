const LABELS: Record<string, string> = {
  AGENT: "Agent proposal",
  SCORE: "Drafted by Score",
  FORM: "Form answers",
  BIZFILE: "Found on BizFile",
  EMAIL: "Emailed in",
  DOCUMENT: "Document",
};

export function proposalSourceLabel(source: string): string {
  return LABELS[source] ?? "Waiting for approval";
}
