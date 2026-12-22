import type { SourcePort } from "../../migrate/source/source-port";

export interface RestoreInput {
  workspaceSlug: string;
  dryRun: boolean;
  source: SourcePort;
}

// What one table's repair found. It holds form settings, ids and counts: never a note's text or a person's name.
export interface RestoreTableReport {
  table: string;
  // Rows of the backup that this repair looks at (questions linked to a list, notes on a contact) and that belong to this workspace.
  considered: number;
  // Rows added (or that a real run would add).
  restore: number;
  // Rows left alone because the same id is already in Oakportal.
  alreadyThere: number;
  // Questions left alone because their form already has a question with the same key.
  keyInUse: number;
  // Rows that still cannot be added, counted by reason.
  cannot: Record<string, number>;
  // How many of the added questions are required (people with a draft in progress will be asked them).
  required: number;
  // Target ids of the rows to add, for the audit entry.
  ids: string[];
  // Rows of this workspace in the backup whose form or contact is no longer in Oakportal. Not added.
  missingParent: number;
  // Questions to add, with the form they go on and the question each follows (form settings only, no client data).
  placed: PlacedQuestion[];
  // Questions left out because they would break the form (a rule that reads a missing question, a repeating section).
  refused: RefusedQuestion[];
  // Titles of forms whose questions are no longer in the order of the backup.
  checkOrder: string[];
  // How many of the rows to add go on a form or contact that is in the recycle bin, where staff do not see them.
  onDeleted: number;
  // Questions left alone (their key is in use) or that cannot be added, each with its form id and key.
  skipped: SkippedQuestion[];
  // Added questions whose options or validation name a key the form does not have.
  renamed: RenamedKeyWarning[];
}

export interface SkippedQuestion {
  formId: string;
  key: string;
  why: string;
}

export interface RenamedKeyWarning {
  formId: string;
  // The added question's key, and the key it names.
  key: string;
  missing: string;
}

export interface PlacedQuestion {
  form: string;
  status: string;
  label: string;
  key: string;
  required: boolean;
  // The label of the question it will follow; null when it goes first.
  follows: string | null;
  // The form is in the recycle bin.
  onDeleted: boolean;
}

export interface RefusedQuestion {
  form: string;
  label: string;
  key: string;
  why: string;
}

// One table's rows to add, and for questions the new order of each form (ids, first to last).
export interface RestoreFound {
  report: RestoreTableReport;
  rows: RestoreRow[];
  orders: Array<{ formId: string; ids: string[] }>;
}

export interface RestoreReport {
  workspaceSlug: string;
  workspaceId: string;
  dryRun: boolean;
  tables: RestoreTableReport[];
  audit: "written" | "dry-run" | "nothing-to-add";
}

// One row the repair will create.
export interface RestoreRow {
  data: Record<string, unknown>;
  // Its form or contact is in the recycle bin.
  onDeleted: boolean;
}
