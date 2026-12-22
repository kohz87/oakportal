import { AppError } from "@/lib/errors";

// A trigger call Score refused or could not take. The message is safe to show the person.
export class ScoreCallError extends AppError {
  readonly failureCode: string;

  constructor(message: string, failureCode: string) {
    super(message, "SCORE_CALL_FAILED", 502);
    // Stored as a step's lastErrorCode and read back by Retry, so it must not follow the class name a build may rename.
    this.name = "ScoreCallError";
    this.failureCode = failureCode;
  }
}
