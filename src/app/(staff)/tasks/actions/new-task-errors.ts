export interface NewTaskFormValues {
  title: string;
  companyId: string;
  // True when "Internal task (no company)" was ticked.
  noCompany: boolean;
}

// The field messages for a Create task form that cannot be saved; empty when it is fine. The title and the company are
// both needed: a task with no company has to be chosen on purpose.
export function newTaskErrors(values: NewTaskFormValues): Record<string, string[]> {
  const errors: Record<string, string[]> = {};
  if (values.title.trim() === "") errors.title = ["Enter a title for the task."];
  if (values.companyId === "" && !values.noCompany) errors.companyId = ["Choose a company, or tick Internal task (no company)."];
  return errors;
}
