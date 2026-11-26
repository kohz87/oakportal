// Pipelines have no archive column, so an archived pipeline is a soft-deleted one carrying this reason. It drops out of
// every picker and list but its versions stay, so tasks already on it keep working. Unarchiving clears both fields.
export const PIPELINE_ARCHIVED_REASON = "ARCHIVED";
