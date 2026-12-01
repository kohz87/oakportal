/** The bell remembers which notifications were read in this browser, under one storage key per person and workspace: "op_notifications_read:<userId>:<workspaceId>". */
export const NOTIFICATIONS_READ_STORAGE_PREFIX = "op_notifications_read:";
export const NOTIFICATIONS_READ_EVENT = "op-notifications-read";
/** The most read marks kept; the oldest drop first. */
export const NOTIFICATIONS_READ_LIMIT = 100;
