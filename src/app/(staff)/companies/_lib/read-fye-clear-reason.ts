import { readOptionalText } from "../../_shared/read-optional-text";

// The reason typed for clearing the year end, or undefined when the box was blank or not shown.
export function readFyeClearReason(formData: FormData): string | undefined {
  return readOptionalText(formData, "fyeClearReason") ?? undefined;
}
