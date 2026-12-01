const ID_NAME = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}(\.[a-z0-9]{1,5})?$/i;

// The title of a file in a list. A file saved under a bare ID (what some uploads and scans are named) reads "Unnamed file", with its
// type when the name has one ("Unnamed PDF file"), instead of a string of letters and digits. Any other name is kept as it is.
export function readableFileTitle(fileName: string): string {
  if (!ID_NAME.test(fileName.trim())) return fileName;
  const extension = fileName.includes(".") ? fileName.slice(fileName.lastIndexOf(".") + 1).toUpperCase() : "";
  return extension ? "Unnamed " + extension + " file" : "Unnamed file";
}
