import { normalizePath } from "@/lib/nav/normalize-path";

// The last path segment of the pages that hold unsaved typing: a new record, an edit, an upload, a file import, a builder.
const FORM_SEGMENTS = new Set(["new", "edit", "upload", "bizfile", "generate", "builder", "import"]);

/** True for a page that holds a form. Back never returns to one of these, because it would lose the typing. */
export function isFormPage(path: string): boolean {
  const last = normalizePath(path).split("/").pop() ?? "";
  return FORM_SEGMENTS.has(last);
}
