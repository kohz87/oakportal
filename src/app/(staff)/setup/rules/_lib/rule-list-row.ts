// One row of the deadline rules list, as plain data for the client table.
export type RuleListRow = {
  id: string;
  code: string;
  name: string;
  authority: string;
  currentVersion: number | null;
  hasDraft: boolean;
};
