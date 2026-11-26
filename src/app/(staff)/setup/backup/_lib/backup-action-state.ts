// What a backup form or button gets back from its server action.
export interface BackupActionState {
  ok?: boolean;
  error?: string;
  fieldErrors?: Record<string, string[]>;
  message?: string;
}
