// Links to a person that carry a status: who deleted, finalized, verified, waived, cancelled, completed or owns a row. When that
// person is not carried over the row is still kept (the status stays), but the report says so per table and column.
const STATUS_FIELD = /^(deleted|finalized|verified|waived|cancelled|markedBilled|completed|resolved|hidden|archived)ById$/;
const STATUS_COLUMNS = new Set(["Task.ownerId", "TaskStage.assigneeId", "Company.ownerUserId"]);

export function isStatusBearingLink(table: string, field: string): boolean {
  return STATUS_FIELD.test(field) || STATUS_COLUMNS.has(table + "." + field);
}
