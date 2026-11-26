import type { PickedFile } from "./add-picked-file";
import type { UploadOptions } from "./upload-options";

// The form data for one upload call: the files and every option, under the names the upload action reads.
export function buildUploadForm(files: PickedFile[], options: UploadOptions): FormData {
  const data = new FormData();
  for (const item of files) data.append("files", item.file);
  data.set("companyId", options.companyId);
  data.set("category", options.category);
  data.set("aiMode", options.aiMode);
  data.set("model", options.model);
  data.set("additionalContext", options.additionalContext);
  if (options.merge) data.set("mergeIntoOne", "on");
  return data;
}
