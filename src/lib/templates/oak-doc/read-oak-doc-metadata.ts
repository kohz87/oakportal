export type OakDocMetadata = {
  storageKey: string;
  sha256: string;
  fileName: string;
  fileSize: number;
  fieldTags: string[];
  // The control tags in the file that Oakportal cannot fill yet (partials, agreement slots, per-person fields), kept in the record when
  // the file is imported or replaced. Null for a record made before this was kept.
  unsupportedTags: string[] | null;
};

// The Word file record of an Oakcloud Word template (contentJson.oakDoc), or null when it does not carry a usable one.
export function readOakDocMetadata(contentJson: unknown): OakDocMetadata | null {
  if (typeof contentJson !== "object" || contentJson === null || Array.isArray(contentJson)) return null;
  const raw = (contentJson as { oakDoc?: unknown }).oakDoc;
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return null;
  const record = raw as Record<string, unknown>;
  const { storageKey, sha256, fileName, fileSize, fieldTags } = record;
  if (typeof storageKey !== "string" || storageKey === "") return null;
  if (typeof sha256 !== "string" || !/^[a-f0-9]{64}$/i.test(sha256)) return null;
  return {
    storageKey,
    sha256: sha256.toLowerCase(),
    fileName: typeof fileName === "string" && fileName !== "" ? fileName : "Template.docx",
    fileSize: typeof fileSize === "number" ? fileSize : 0,
    unsupportedTags: Array.isArray(record.unsupportedTags) ? record.unsupportedTags.filter((tag): tag is string => typeof tag === "string") : null,
    fieldTags: Array.isArray(fieldTags) ? fieldTags.filter((tag): tag is string => typeof tag === "string") : [],
  };
}
