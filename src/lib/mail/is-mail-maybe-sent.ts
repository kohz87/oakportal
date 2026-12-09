import { AppError } from "@/lib/errors";

// The code of a Graph send that may have gone out (see graphMailMaybeSent). Callers treat it as delivered: never send it again automatically.
export const MAIL_MAYBE_SENT_CODE = "MAIL_GRAPH_MAYBE_SENT";

// True for the error sendMail or sendQueuedMail throws when the mail may already have been sent.
export function isMailMaybeSent(err: unknown): boolean {
  return err instanceof AppError && err.code === MAIL_MAYBE_SENT_CODE;
}
