import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// Checkboxes are for picking several items, a consent tick and form fields. On/off settings use TogglePill, which is a real
// checkbox styled as a switch. Each file below may hold this many checkbox inputs; a new one needs a reason added here.
const CHECKBOX = /\btype=(?:"checkbox"|\{[^}]*["']checkbox["'])/g;

const EXPECTED: Record<string, number> = {
  "src/components/ui/TogglePill.tsx": 1,
  "src/components/ui/ColumnsChooser.tsx": 1,
  "src/app/(public)/s/[token]/_components/ConsentPanel.tsx": 1,
  // A choice on the public form, and a nested choice under it: several picks, not a setting.
  "src/app/(public)/f/[publicId]/_components/PublicChoiceOption.tsx": 1,
  "src/app/(public)/f/[publicId]/_components/PublicChoiceChildren.tsx": 1,
  // "Use this signature for all signature fields": a consent-style tick inside the signature dialog.
  "src/app/(public)/f/[publicId]/_components/PublicSignatureDialog.tsx": 1,
  "src/app/(staff)/money/billing/_components/BillingSelectAll.tsx": 1,
  "src/app/(staff)/money/billing/_components/BillingTable.tsx": 1,
  "src/app/(staff)/companies/[id]/_components/CheckGroup.tsx": 1,
  "src/app/(staff)/companies/[id]/_components/documents/RequestDocumentsForm.tsx": 2,
  "src/app/(staff)/companies/_components/CompanyTable.tsx": 1,
  // Whom to check, and in the same list whether to find similar spellings too (the mock-up the owner agreed to).
  "src/app/(staff)/_shared/screening/RunCheckButton.tsx": 2,
  "src/app/(staff)/documents/forms/[id]/_components/FormResponsesTable.tsx": 1,
  "src/app/(staff)/documents/forms/[id]/_components/settings/ResponseColumnsCard.tsx": 1,
  // The questions that name a response: a list pick.
  "src/app/(staff)/documents/forms/[id]/_components/settings/RespondentSettingsCard.tsx": 1,
  "src/app/(staff)/documents/generate/_components/RequestMissingForm.tsx": 2,
  "src/app/(staff)/documents/generate/_components/PartyContactSearch.tsx": 1,
  "src/app/(staff)/documents/generate/_components/PartySourceList.tsx": 1,
  // The documents that go into one envelope: several picks from a list.
  "src/app/(staff)/documents/generate/_components/EnvelopeDialog.tsx": 1,
  "src/app/(staff)/documents/vault/[id]/_components/VaultDetailsForm.tsx": 1,
  "src/app/(staff)/documents/vault/_components/financial/FinancialReviewForm.tsx": 1,
  "src/app/(staff)/documents/generated/_components/GeneratedSelectAll.tsx": 1,
  "src/app/(staff)/documents/generated/_components/GeneratedTable.tsx": 1,
  "src/app/(staff)/contacts/_components/ContactContactFields.tsx": 1,
  "src/app/(staff)/tasks/[id]/_components/ChecklistTick.tsx": 1,
  "src/app/(staff)/setup/catalog/_components/VariantForm.tsx": 1,
  // The groups a person question lists: several picks.
  "src/components/editor/fields/PersonGroupsField.tsx": 1,
  // The sections to print in a template's preview: several picks from a list.
  "src/app/(staff)/setup/templates/[id]/_components/PreviewWithSections.tsx": 1,
  // Ticked rows of the Templates and Sections lists, to move several to the recycle bin.
  "src/app/(staff)/setup/bin/_components/TickRow.tsx": 1,
  // What stays when all else goes to the recycle bin: several picks from a list.
  "src/app/(staff)/setup/templates/clear/_components/KeepRow.tsx": 1,
  // The sections of the library that go into a template or a document: several picks from a list.
  "src/components/sections/LibraryPicks.tsx": 1,
  "src/app/(staff)/setup/mcp/_components/NewAgentTokenForm.tsx": 1,
  // The permission grid stays checkboxes: it is a grid of several picks, not a set of on/off settings.
  "src/app/(staff)/setup/roles/_components/PermissionRow.tsx": 1,
};

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return files(path);
    return /\.tsx$/.test(name) && !/\.test\.tsx$/.test(name) ? [path] : [];
  });
}

function checkboxCounts(): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const path of files("src")) {
    const hits = readFileSync(path, "utf8").match(CHECKBOX);
    if (hits) counts[path] = hits.length;
  }
  return counts;
}

describe("checkboxes", () => {
  it("are only where a selection, consent or form field needs one", () => {
    expect(checkboxCounts(), "Use TogglePill for on/off settings; add here only for selection, consent or form fields.").toEqual(EXPECTED);
  });

  it("the pattern catches type=\"checkbox\" and a checkbox chosen by a condition", () => {
    expect('<input type="checkbox" />'.match(CHECKBOX)).toHaveLength(1);
    expect('<input type={on ? "checkbox" : "radio"} />'.match(CHECKBOX)).toHaveLength(1);
  });

  it("the pattern ignores a type property in an object", () => {
    expect('const kind = { type: "checkbox" };'.match(CHECKBOX)).toBeNull();
  });
});
