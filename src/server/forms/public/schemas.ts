import { z } from "zod";

// A form's public id: the path segment of /f/<publicId>. Letters, digits, dash and underscore only.
export const publicIdSchema = z
  .string()
  .trim()
  .min(6)
  .max(64)
  .regex(/^[A-Za-z0-9_-]+$/);

// A resume or contact-link token as it appears in a URL (base64url, 32 random bytes).
export const formTokenSchema = z
  .string()
  .min(20)
  .max(200)
  .regex(/^[A-Za-z0-9_-]+$/);
