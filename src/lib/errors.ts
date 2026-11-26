// Typed application errors. Services throw these; route handlers and
// server actions map them to HTTP status codes or form errors.

export class AppError extends Error {
  readonly code: string;
  readonly httpStatus: number;

  constructor(message: string, code: string, httpStatus: number) {
    super(message);
    this.name = new.target.name;
    this.code = code;
    this.httpStatus = httpStatus;
  }
}

export class NotFoundError extends AppError {
  constructor(message = "Not found") {
    super(message, "NOT_FOUND", 404);
  }
}

export class PermissionError extends AppError {
  constructor(message = "You do not have permission to do this") {
    super(message, "PERMISSION_DENIED", 403);
  }
}

export class ValidationError extends AppError {
  readonly fieldErrors: Record<string, string[]>;

  constructor(message = "Some fields are invalid", fieldErrors: Record<string, string[]> = {}) {
    super(message, "VALIDATION_FAILED", 422);
    this.fieldErrors = fieldErrors;
  }
}

export class ConflictError extends AppError {
  constructor(message = "This conflicts with the current state") {
    super(message, "CONFLICT", 409);
  }
}

// HTTP status for any thrown value. Unknown errors are 500.
export function httpStatusOf(err: unknown): number {
  return err instanceof AppError ? err.httpStatus : 500;
}
