// One choice of a question as stored, whichever shape it was written in. The value is kept exactly as stored.
export interface FieldChoice {
  value: string;
  label: string;
  defaultSelected: boolean;
  requiredSelected: boolean;
  bodyHtml: string | null;
  stored: unknown;
}
