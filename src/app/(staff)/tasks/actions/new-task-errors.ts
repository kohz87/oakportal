export interface NewTaskFormValues {
  companyId: string;
  // True when "Internal task (no company)" was switched on.
  noCompany: boolean;
}

// The field messages for a Create task form that cannot be saved; empty when it is fine. A task with no company has to
// be chosen on purpose. The title is optional.
export function newTaskErrors(values: NewTaskFormValues): Record<string, string[]> {
  const errors: Record<string, string[]> = {};
  if (values.companyId === "" && !values.noCompany) errors.companyId = ["Choose a company, or switch on Internal task (no company)."];
  return errors;
}
