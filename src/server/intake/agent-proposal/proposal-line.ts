// One piece of a line's value: plain text, or the name of a record with a link to it.
export interface ProposalLinePart {
  text: string;
  href: string | null;
}

// One row of an agent's proposal as a person reads it: a plain label and its value (several records make several parts).
export interface ProposalLine {
  label: string;
  parts: ProposalLinePart[];
}
