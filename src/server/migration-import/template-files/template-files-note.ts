// The lines kept on the import's card for the template files restore. The running line is replaced by the outcome; a later restore replaces that.
export const TEMPLATE_FILES_NOTE_PREFIX = "Template files";
export const TEMPLATE_FILES_RUNNING_NOTE = "Template files: the restore is running.";
export const TEMPLATE_FILES_INTERRUPTED_NOTE = "Template files: the restore was interrupted. Run it again.";
// The ids (never names) of the backup's workspaces, kept for a restore that found nothing for the acting workspace. The card turns them into names the viewer may see.
export const TEMPLATE_FILES_WORKSPACES_PREFIX = "Template files: backup workspaces ";
// A running line older than this is from a restore that was cut short (the server stopped), so the page stops refreshing for it.
export const TEMPLATE_FILES_RUNNING_MAX_MS = 2 * 60 * 60 * 1000;
