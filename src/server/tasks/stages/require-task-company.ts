import { ValidationError } from "@/lib/errors";

// The form, document request and service stages act on the task's company, so the task must have one.
export function requireTaskCompany(companyId: string | null): string {
  if (!companyId) throw new ValidationError("Link a company to this task before running this stage.", { companyId: ["The task has no company."] });
  return companyId;
}
