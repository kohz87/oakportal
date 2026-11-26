// What a Score form or button gets back from its server action.
export interface ScoreActionState {
  ok?: boolean;
  error?: string;
  fieldErrors?: Record<string, string[]>;
  message?: string;
  jobId?: string | null;
  queueId?: string | null;
}
