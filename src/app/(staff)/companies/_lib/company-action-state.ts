export interface CompanyActionState {
  ok?: boolean;
  error?: string;
  fieldErrors?: Record<string, string[]>;
  values?: Record<string, string>;
  /** Counts the failed submissions, so repeatable rows are rebuilt from the echoed values. */
  attempt?: number;
}

export const INITIAL_COMPANY_ACTION_STATE: CompanyActionState = {};
