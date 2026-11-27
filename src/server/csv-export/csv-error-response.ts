import { AppError } from "@/lib/errors";
import { httpStatusOf } from "@/lib/http-status-of";

// An export that failed, as JSON with a message and the right status (403, 404, 422...). Never a stack or internal text.
export function csvErrorResponse(err: unknown): Response {
  const message = err instanceof AppError ? err.message : "Something went wrong. Try again.";
  return Response.json({ error: message }, { status: httpStatusOf(err) });
}
