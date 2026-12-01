// Audit action names for the Oakcloud import. Summaries never carry a password, key, ID number or row value.
export const IMPORT_AUDIT = {
  uploadStarted: "OAKCLOUD_IMPORT_UPLOAD_STARTED",
  uploadFinished: "OAKCLOUD_IMPORT_UPLOAD_FINISHED",
  uploadFailed: "OAKCLOUD_IMPORT_UPLOAD_FAILED",
  previewStarted: "OAKCLOUD_IMPORT_PREVIEW_STARTED",
  previewFinished: "OAKCLOUD_IMPORT_PREVIEW_FINISHED",
  previewFailed: "OAKCLOUD_IMPORT_PREVIEW_FAILED",
  importStarted: "OAKCLOUD_IMPORT_IMPORT_STARTED",
  importFinished: "OAKCLOUD_IMPORT_IMPORT_FINISHED",
  importFailed: "OAKCLOUD_IMPORT_IMPORT_FAILED",
  templateFilesStarted: "OAKCLOUD_IMPORT_TEMPLATE_FILES_STARTED",
  templateFilesFinished: "OAKCLOUD_IMPORT_TEMPLATE_FILES_FINISHED",
  templateFilesFailed: "OAKCLOUD_IMPORT_TEMPLATE_FILES_FAILED",
  fileRemoved: "OAKCLOUD_IMPORT_FILE_REMOVED",
  entryDeleted: "OAKCLOUD_IMPORT_ENTRY_DELETED",
} as const;
