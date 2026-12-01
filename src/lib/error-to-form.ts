import { unstable_rethrow } from "next/navigation";
import { AppError, ConflictError, ValidationError } from "@/lib/errors";
import { logUnexpectedError } from "@/lib/log/log-unexpected-error";

export const GENERIC_FORM_ERROR = "Something went wrong. Try again.";

export type MappedFormError = { error: string; fieldErrors: Record<string, string[]>; known: boolean; isValidation: boolean; errorId?: string };

// The one mapper from a thrown value to form text. A ValidationError keeps its field errors, any other AppError
// shows its own message (written for people), and anything unexpected is logged once through the redacting logger
// and shown as a generic line with an error reference.
export function errorToForm(err: unknown, context: string, generic: string = GENERIC_FORM_ERROR): MappedFormError {
  // redirect(), notFound() and other Next control-flow errors must keep travelling, never become a form message.
  unstable_rethrow(err);
  if (err instanceof ValidationError) return { error: err.message, fieldErrors: err.fieldErrors, known: true, isValidation: true };
  if (err instanceof ConflictError && Object.keys(err.fieldErrors).length > 0) return { error: err.message, fieldErrors: err.fieldErrors, known: true, isValidation: true };
  if (err instanceof AppError) return { error: err.message, fieldErrors: {}, known: true, isValidation: false };
  const errorId = logUnexpectedError(context, err);
  return { error: generic + " (Reference " + errorId + ")", fieldErrors: {}, known: false, isValidation: false, errorId };
}
