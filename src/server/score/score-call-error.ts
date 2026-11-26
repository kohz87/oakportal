import { AppError } from "@/lib/errors";

// A trigger call Score refused or could not take. The message is safe to show the person.
export class ScoreCallError extends AppError {
  readonly failureCode: string;

  constructor(message: string, failureCode: string) {
    super(message, "SCORE_CALL_FAILED", 502);
    this.failureCode = failureCode;
  }
}
