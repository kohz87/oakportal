import { AppError } from "@/lib/errors";

// A Retry that waits for the person to confirm it. The message says why and is shown beside "Retry anyway".
export class RetryNeedsConfirmError extends AppError {
  constructor(message: string) {
    super(message, "AUTOMATION_RETRY_NEEDS_CONFIRM", 409);
    this.name = "RetryNeedsConfirmError";
  }
}
