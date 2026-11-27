import { AppError } from "./errors";

// HTTP status for any thrown value. Unknown errors are 500.
export function httpStatusOf(err: unknown): number {
  return err instanceof AppError ? err.httpStatus : 500;
}
