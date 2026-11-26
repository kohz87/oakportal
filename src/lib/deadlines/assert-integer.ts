import { ValidationError } from "@/lib/errors";

export function assertInteger(value: number, name: string): void {
  if (!Number.isSafeInteger(value)) {
    throw new ValidationError(name + " must be a safe integer", { [name]: [String(value)] });
  }
}
