// The keys of the company name questions in a form (the questions the submit-time check reads).
export function nameCheckFieldKeys(fields: ReadonlyArray<{ key: string; type: string }>): string[] {
  return fields.filter((field) => field.type === "COMPANY_NAME_CHECK").map((field) => field.key);
}
