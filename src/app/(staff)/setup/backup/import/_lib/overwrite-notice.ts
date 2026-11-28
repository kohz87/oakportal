// The sentence shown in the preview and next to Import now when the target workspace already exists.
export function overwriteNotice(names: readonly string[]): string | null {
  if (names.length === 0) return null;
  return (
    names.join(", ") +
    (names.length === 1 ? " already exists" : " already exist") +
    " in Oakportal. Importing again overwrites any edits made in Oakportal to the rows that came from the backup with the backup's values. " +
    "People already in Oakportal and rows no longer in the backup are left as they are. No one is added to or put back into an existing workspace: the people in the backup are listed in the report for an Admin to add by hand. Only an active Admin of the workspace can import into it."
  );
}
