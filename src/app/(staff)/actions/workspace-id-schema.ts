import { z } from "zod";

// A workspace id is a cuid (letters and digits) or an imported Oakcloud tenant id (a UUID with dashes).
export const workspaceIdSchema = z
  .string()
  .min(1)
  .max(64)
  .regex(/^[A-Za-z0-9][A-Za-z0-9-]*$/, "Workspace id must be letters, digits and dashes only.");
