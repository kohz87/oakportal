import { AppError } from "@/lib/errors";
import { ScoreCallError } from "./score-call-error";

// A short plain-English reason a send failed, safe to show the person: the message of Score's refusal or of our own check, or a
// general line for anything unexpected. The code is for the audit trail (Score's refusal code, or the error's own).
export function askScoreFailureReason(err: unknown): { text: string; code: string } {
  if (err instanceof ScoreCallError) return { text: err.message.slice(0, 200), code: err.failureCode };
  if (err instanceof AppError) return { text: err.message.slice(0, 200), code: err.code };
  return { text: "Something went wrong while sending it to Score.", code: "error" };
}
