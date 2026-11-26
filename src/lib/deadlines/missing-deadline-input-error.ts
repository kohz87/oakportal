import { ValidationError } from "@/lib/errors";

// Raised when an expression needs a value the caller did not supply. COALESCE catches this one
// type and tries its next candidate; every other error propagates.
export class MissingDeadlineInputError extends ValidationError {}
