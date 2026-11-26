export interface CompanyActionState {
  ok?: boolean;
  error?: string;
  fieldErrors?: Record<string, string[]>;
  values?: Record<string, string>;
}

export const INITIAL_COMPANY_ACTION_STATE: CompanyActionState = {};
