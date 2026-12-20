// The names a file name template may use, with a plain description for the settings screen. Names are lower case with
// underscores, so a template reads the same everywhere. FILE_NAME_VARIABLES work for the whole response (a PDF name);
// UPLOAD_FILE_NAME_VARIABLES work only for an uploaded file, on top of those.
export const FILE_NAME_VARIABLES: readonly { name: string; description: string }[] = [
  { name: "form_title", description: "The name of the form" },
  { name: "form_slug", description: "The short name of the form, as used in its address" },
  { name: "submission_id", description: "The reference number of the response" },
  { name: "datetime_stamp", description: "When it was sent, in Singapore time, like 6 Mar 26 - 9.51PM" },
  { name: "date_stamp", description: "The day it was sent, in Singapore time, like 6 Mar 26" },
  { name: "time_stamp", description: "The time it was sent, in Singapore time, like 9.51PM" },
];

export const UPLOAD_FILE_NAME_VARIABLES: readonly { name: string; description: string }[] = [
  { name: "field_key", description: "The key of the question the file was sent with" },
  { name: "upload_id", description: "The reference number of the uploaded file" },
  { name: "original_filename", description: "The file name as it was uploaded, with its extension" },
  { name: "original_basename", description: "The file name as it was uploaded, without its extension" },
  { name: "original_extension", description: "The extension of the uploaded file, like pdf" },
  { name: "file_index", description: "The place of the file when several were sent, starting at 1" },
];
