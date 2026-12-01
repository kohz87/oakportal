export interface AttachmentFile {
  uploadId: string;
  fieldKey: string | null;
  fileName: string;
}

// A name for each attached file that tells them apart: the question it answers and the file's own name, with 1, 2, 3 added
// when the same pair appears again ("Passport copy · Image.jpg (2)"). Returned in the order given, keyed by upload id.
export function attachmentNames(files: readonly AttachmentFile[], labelOf: (fieldKey: string | null) => string | null): Map<string, string> {
  const base = files.map((file) => {
    const label = labelOf(file.fieldKey);
    return label ? label + " · " + file.fileName : file.fileName;
  });
  const total = new Map<string, number>();
  for (const name of base) total.set(name, (total.get(name) ?? 0) + 1);
  const seen = new Map<string, number>();
  return new Map(
    files.map((file, index) => {
      const name = base[index] ?? file.fileName;
      if ((total.get(name) ?? 0) < 2) return [file.uploadId, name] as const;
      const nth = (seen.get(name) ?? 0) + 1;
      seen.set(name, nth);
      return [file.uploadId, name + " (" + nth + ")"] as const;
    }),
  );
}
