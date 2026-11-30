import { z } from "zod";

// The key an agent sends so a repeated act call (a retry after a timeout) is never run twice.
export const IDEMPOTENCY_KEY = z.string().regex(/^[A-Za-z0-9_-]{8,80}$/, "Use 8 to 80 letters, digits, - or _.");
