import { ValidationError } from "@/lib/errors";

export function fieldError(field: string, message: string): ValidationError {
  return new ValidationError(message, { [field]: [message] });
}
