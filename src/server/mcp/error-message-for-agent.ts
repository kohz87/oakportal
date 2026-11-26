import { z } from "zod";
import { AppError } from "@/lib/errors";

// The message an agent may see. Our own errors carry a sentence for the user; anything else is kept from the agent.
export function errorMessageForAgent(err: unknown): string {
  if (err instanceof AppError) return err.message;
  if (err instanceof z.ZodError) return "The arguments are not valid. Check the tool's input.";
  return "The tool could not complete. A person can check the audit log.";
}
