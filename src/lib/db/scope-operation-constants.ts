export const READ_OPERATIONS = ["findUnique", "findUniqueOrThrow", "findFirst", "findFirstOrThrow", "findMany", "count", "aggregate", "groupBy"];
export const WRITE_OPERATIONS = ["update", "updateMany", "delete", "deleteMany"];
export const CREATE_OPERATIONS = ["create", "createMany", "createManyAndReturn"];
export const KNOWN_OPERATIONS = [...READ_OPERATIONS, ...WRITE_OPERATIONS, ...CREATE_OPERATIONS, "upsert"];

// AuditLog is append-only through the scoped client.
export const AUDIT_LOG_BLOCKED = ["update", "updateMany", "upsert", "delete", "deleteMany"];

// Json columns hold plain data, so object values in them are not nested writes.
export const JSON_FIELDS: Record<string, readonly string[]> = {
  AuditLog: ["before", "after"],
  Proposal: ["changes"],
  Company: ["taskIntegrationContext"],
  ContactMergeOperation: ["masterSnapshot", "sourceSnapshots", "fingerprints", "fieldDecisions", "movedRecordCounts", "matchingReasons"],
};
