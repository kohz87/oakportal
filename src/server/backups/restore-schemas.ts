import { z } from "zod";
import { backupIdSchema } from "./schemas";

export const RESTORE_WORD = "RESTORE";

// What a restore needs from the person: the backup, its password when it is locked, and the typed word.
export const restoreWorkspaceSchema = backupIdSchema.extend({
  password: z.string().optional(),
  confirm: z.literal(RESTORE_WORD, { message: "Type RESTORE in capitals to confirm." }),
});
