import { applyFileNameTemplate } from "./apply-file-name-template";
import { responseNameVariables } from "./response-name-variables";
import { fileExtension } from "./file-extension";
import { safeFileName } from "./safe-file-name";
import { maskSplitIdText } from "./mask-split-id-text";
import { stripTrailingExtension } from "./strip-trailing-extension";

// The download name of each file of one response (or draft), by upload id. A file whose question has an upload file-name template gets the
// template filled in, with the extra placeholders (field_key, upload_id, original_filename, original_basename, original_extension,
// file_index). Other files keep their stored name. Every name is made unique within the response, case-insensitively, with -2, -3 before the
// extension. Names that keep their stored name count as taken first. ID numbers in a name are masked.
export function uploadDownloadNames(input: {
  uploads: { uploadId: string; fieldKey: string | null; fileName: string; mimeType: string }[];
  fieldTemplates: ReadonlyMap<string, string>;
  formTitle: string;
  formSlug: string;
  submissionId: string;
  submittedAt: Date;
  answers: Record<string, unknown>;
}): Map<string, string> {
  const names = new Map<string, string>();
  const taken = new Set<string>();
  const templated: number[] = [];
  input.uploads.forEach((upload, index) => {
    const template = upload.fieldKey ? input.fieldTemplates.get(upload.fieldKey) : undefined;
    if (template === undefined) {
      names.set(upload.uploadId, upload.fileName);
      taken.add(upload.fileName.toLowerCase());
    } else {
      templated.push(index);
    }
  });
  for (const index of templated) {
    const upload = input.uploads[index]!;
    const template = input.fieldTemplates.get(upload.fieldKey ?? "") ?? "";
    const extension = fileExtension(upload.fileName, upload.mimeType);
    const basename = stripTrailingExtension(upload.fileName, extension);
    const variables = responseNameVariables({
      formTitle: input.formTitle,
      formSlug: input.formSlug,
      submissionId: input.submissionId,
      submittedAt: input.submittedAt,
      answers: input.answers,
      extra: {
        field_key: upload.fieldKey ?? "",
        upload_id: upload.uploadId,
        original_filename: upload.fileName,
        original_basename: basename,
        original_extension: extension.replace(/^\./, ""),
        file_index: String(index + 1),
      },
    });
    // Masked before cleaning: dropping a character can join an ID number to the letter or digit beside it, where it is no longer
    // recognised. Each value is masked too, as the pattern can put a letter or digit straight after it.
    const masked = Object.fromEntries(Object.entries(variables).map(([key, value]) => [key, maskSplitIdText(value)]));
    const filled = maskSplitIdText(applyFileNameTemplate(template, masked).trim());
    const stem = safeFileName(stripTrailingExtension(filled, extension), "", maskSplitIdText(basename) || "file");
    let name = stem + extension;
    for (let n = 2; taken.has(name.toLowerCase()); n++) name = stem + "-" + n + extension;
    taken.add(name.toLowerCase());
    names.set(upload.uploadId, name);
  }
  // A person typed or the template filled in an ID number: staff see it masked, as everywhere else on screen and in files.
  // Masking can make two names equal, so they are made unique again after it.
  const seen = new Set<string>();
  for (const [id, name] of names) {
    const masked = maskSplitIdText(name);
    const dot = masked.lastIndexOf(".");
    const stem = dot > 0 ? masked.slice(0, dot) : masked;
    const ext = dot > 0 ? masked.slice(dot) : "";
    let unique = masked;
    for (let n = 2; seen.has(unique.toLowerCase()); n++) unique = stem + "-" + n + ext;
    seen.add(unique.toLowerCase());
    names.set(id, unique);
  }
  return names;
}
