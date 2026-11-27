const TEXT: Record<string, string> = {
  backup_refused: "The backup was refused. Check the password, and that the file is a complete Oakcloud backup.",
  disk_error: "The server could not write its working files. Free disk space and try again.",
  interrupted: "The run was interrupted, for example by a server restart. Preview again.",
  run_failed: "The run did not finish. Nothing was lost; try again, and check the audit log if it repeats.",
};

// The sentence for a stored error code. Unknown codes get the general sentence.
export function importErrorText(code: string | null): string | null {
  if (code === null) return null;
  return TEXT[code] ?? TEXT.run_failed;
}
