import { ValidationError } from "@/lib/errors";

// The one refusal for a service whose scope of work is a Word partial (a pinned Word file), which Oakportal cannot write into a letter yet.
export function wordPartialScopeError(serviceName: string): ValidationError {
  return new ValidationError("The scope of work for " + serviceName + " is a Word partial, which Oakportal can't fill in yet.");
}
