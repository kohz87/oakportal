import { z } from "zod";
import { AppError, ValidationError } from "@/lib/errors";
import { validationMessageForAgent } from "./validation-message-for-agent";

// The message an agent may see. Our own errors carry a sentence for the user; anything else is kept from the agent.
// A validation error also lists each wrong field with its message, so the agent knows what to fix.
export function errorMessageForAgent(err: unknown): string {
  if (err instanceof ValidationError) return validationMessageForAgent(err);
  if (err instanceof AppError) return err.message;
  if (err instanceof z.ZodError) return "The arguments are not valid. Check the tool's input.";
  return "The tool could not complete. A person can check the audit log.";
}
