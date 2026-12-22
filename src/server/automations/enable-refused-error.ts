import { AppError } from "@/lib/errors";

// Turning an automation on was refused. The problems are plain sentences, one per thing to fix, shown as a list.
export class EnableRefusedError extends AppError {
  readonly problems: string[];
  constructor(problems: string[]) {
    super("This automation cannot be turned on yet.", "AUTOMATION_NOT_READY", 422);
    this.name = "EnableRefusedError";
    this.problems = problems;
  }
}
