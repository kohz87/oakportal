import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// A dialog already moves focus to its first field. A field with autoFocus grabs focus first, so the dialog then remembers that field as
// "where focus was" and, on Escape, tries to return focus to a field that is gone: focus drops to the page top.
const FORMS = [
  "src/app/(staff)/documents/forms/_components/NewFormForm.tsx",
  "src/app/(staff)/setup/templates/_components/NewTemplateForm.tsx",
  "src/app/(staff)/setup/sections/_components/AddSectionForm.tsx",
  "src/app/(staff)/documents/forms/[id]/responses/[rid]/_components/LinkResponseDialog.tsx",
];

describe("forms that open inside a Dialog", () => {
  it.each(FORMS)("%s leaves first focus to the dialog", (path) => {
    expect(readFileSync(path, "utf8")).not.toMatch(/\bautoFocus\b/);
  });
});
