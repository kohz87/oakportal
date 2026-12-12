const DEFAULT_LABEL: Record<string, string> = {
  SIGNATURE: "Signature",
  INITIALS: "Initials",
  DATE_SIGNED: "Date signed",
  NAME: "Full name",
  COMPANY: "Company",
  TITLE: "Title",
  TEXT: "Text",
  CHECKBOX: "Confirmation",
};

// The name shown on a field box when the sender gave none: the kind of field, in plain words.
export function signFieldLabel(type: string, label: string | null): string {
  const given = label?.trim();
  return given ? given : (DEFAULT_LABEL[type] ?? "Field");
}
