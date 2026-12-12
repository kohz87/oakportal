// One row of the deadline rules list, as plain data.
export type RuleListRow = {
  id: string;
  code: string;
  name: string;
  authority: string;
  /** The rule in one line (the due rule), from the reviewed preset while its milestones are unedited, else described from the stored milestones. */
  plainRule: string;
  currentVersion: number | null;
  hasDraft: boolean;
};
