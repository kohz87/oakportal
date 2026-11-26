// The archive entry that holds one stored file's bytes. The id is used, not the file name, so names cannot collide.
export function fileEntryName(fileId: string): string {
  return "files/" + fileId;
}
