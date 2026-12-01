import { summariseFieldErrors } from "@/lib/validation/summarise-field-errors";

const GENERIC_VALIDATION_MESSAGE = "Some fields are invalid";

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

  // The generic line (the default) is replaced by the real summary when field messages exist: the one wrong field's own
  // message, or "N fields need attention", so no thrower has to count.
  constructor(message = GENERIC_VALIDATION_MESSAGE, fieldErrors: Record<string, string[]> = {}) {
    super(message === GENERIC_VALIDATION_MESSAGE && Object.keys(fieldErrors).length > 0 ? summariseFieldErrors(fieldErrors) : message, "VALIDATION_FAILED", 422);
    this.fieldErrors = fieldErrors;
  }
}

export class ConflictError extends AppError {
  // Set when the clash is with one field's value (a code already taken), so a form can show it beside that field.
  readonly fieldErrors: Record<string, string[]>;

  constructor(message = "This conflicts with the current state", fieldErrors: Record<string, string[]> = {}) {
    super(message, "CONFLICT", 409);
    this.fieldErrors = fieldErrors;
  }
}
