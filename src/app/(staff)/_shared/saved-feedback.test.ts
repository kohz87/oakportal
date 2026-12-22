import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const STAFF = "src/app/(staff)/";
const read = (path: string) => readFileSync(STAFF + path, "utf8");

// Every save says so: a toast ("Account saved"), not a tiny grey line that Ask Score can hide.
const TOASTING_FORMS = [
  "services/_components/AssignClientOwnerForm.tsx",
  "communication/_components/LogCommunicationForm.tsx",
  "companies/[id]/_components/AddOfficerForm.tsx",
  "companies/[id]/_components/fee-lines/FeeLineForm.tsx",
  "companies/[id]/_components/SetPeriodForm.tsx",
  "companies/[id]/_components/documents/RequestDocumentsForm.tsx",
  "contacts/_components/AddContactDetailForm.tsx",
  "contacts/_components/LinkCompanyForm.tsx",
  "documents/generated/[id]/_components/RenameForm.tsx",
  "money/coa/_components/AccountForm.tsx",
  "money/coa/_components/MappingForm.tsx",
  "money/fx/_components/ManualRateForm.tsx",
  "money/billing/_components/DeferForm.tsx",
  "money/billing/_components/WaiveForm.tsx",
  "money/billing/_components/QuantityForm.tsx",
  "pipelines/[id]/_components/StageForm.tsx",
  "services/_components/AssignServiceForm.tsx",
  "services/_components/EditServiceForm.tsx",
  "services/_components/EndServiceForm.tsx",
  "setup/workspace/_components/WorkspaceSettingsForm.tsx",
  "setup/calendar/_components/AddHolidayForm.tsx",
  "setup/calendar/_components/AddCalendarForm.tsx",
  "setup/roles/_components/CreateRoleForm.tsx",
  "setup/roles/_components/RenameRoleForm.tsx",
  "setup/catalog/_components/FamilyForm.tsx",
  "setup/catalog/_components/VariantForm.tsx",
  "setup/catalog/_components/FeeTemplateForm.tsx",
  "setup/connectors/_components/ConnectorForm.tsx",
  "setup/users/_components/ChangeRoleForm.tsx",
  "documents/forms/[id]/builder/_components/AddFieldForm.tsx",
  "documents/forms/[id]/builder/_components/FieldEditDrawer.tsx",
  "tasks/[id]/_components/EditTaskForm.tsx",
  "documents/forms/[id]/_components/FormSettingsForm.tsx",
  "documents/generated/[id]/_components/DocumentEditor.tsx",
  "profile/signature/_components/TypedSignatureForm.tsx",
  "setup/rules/_components/DraftEditor.tsx",
  "setup/roles/_components/RolePermissionEditor.tsx",
  "deadlines/_components/DeadlineOwnerForm.tsx",
];

describe("forms that save show a toast", () => {
  it.each(TOASTING_FORMS)("%s tells the person it worked", (path) => {
    const source = read(path);
    expect(source).toMatch(/useSavedToast\(|useKeptForm(<[^>]*>)?\([^;]*, "[A-Z]/);
  });

  // Its own test (MarkFailedForm.saved.test.tsx) checks when it says so: the form leaves the page with the answer.
  it("Mark failed tells the person it worked", () => {
    expect(read("tasks/[id]/_components/MarkFailedForm.tsx")).toContain('toast("Task marked as failed")');
  });

  it("the tiny grey Saved. lines are gone", () => {
    for (const path of ["tasks/[id]/_components/EditTaskForm.tsx", "documents/forms/[id]/_components/FormSettingsForm.tsx", "profile/signature/_components/TypedSignatureForm.tsx", "profile/signature/_components/SpecimenEditor.tsx"]) {
      expect(read(path)).not.toMatch(/>Saved\.</);
    }
  });
});

describe("saves that open another page leave a message for it", () => {
  const REDIRECTING = [
    "companies/actions/create-company-action.ts",
    "companies/actions/update-company-action.ts",
    "contacts/actions/create-contact-action.ts",
    "contacts/actions/update-contact-action.ts",
    "companies/[id]/actions/create-agreement-action.ts",
    "acra/actions/add-acra-as-prospect-action.ts",
    "setup/rules/actions/create-rule-action.ts",
  ];
  it.each(REDIRECTING)("%s sets the flash message before it redirects", (path) => {
    const source = read(path);
    expect(source.indexOf("await setFlashMessage(")).toBeGreaterThan(-1);
    expect(source.indexOf("await setFlashMessage(")).toBeLessThan(source.lastIndexOf("redirect("));
  });
});

describe("dialogs", () => {
  it("the Request documents panel opens with nothing ticked", () => {
    expect(read("companies/[id]/_components/documents/RequestDocumentsForm.tsx")).not.toMatch(/defaultChecked/);
  });
  it("the Link company dialog has real labels, not placeholder-only fields", () => {
    const source = read("contacts/_components/LinkCompanyForm.tsx");
    expect(source).toContain('<Field label="Company">');
    expect(source).toContain("<RoleSelectField errors={errors.relationship} />");
    expect(read("_shared/RoleSelectField.tsx")).toContain('<Field label="Role">');
  });
});

describe("pages with edits warn before they are left", () => {
  const GUARDED = [
    "companies/_components/CompanyForm.tsx",
    "companies/_components/CompanyEditForm.tsx",
    "contacts/_components/ContactForm.tsx",
    "tasks/[id]/_components/EditTaskForm.tsx",
    "documents/generated/[id]/_components/DocumentEditor.tsx",
    "documents/generate/_components/GenerateWizard.tsx",
  ];
  it.each(GUARDED)("%s renders UnsavedChangesGuard", (path) => {
    expect(read(path)).toContain("<UnsavedChangesGuard");
  });
});

describe("the SSIC code box", () => {
  const source = read("companies/_components/SsicCombobox.tsx");
  it("tells the form it changed when a code is picked with the mouse", () => {
    expect(source).toContain("markDialogDirty(inputRef.current)");
  });
  it("routes its keys through decideSsicKey, which is unit-tested", () => {
    expect(source).toContain("decideSsicKey(event.key");
  });
  it("keeps its notes inside the list and uses no block elements inside the field label", () => {
    expect(source).not.toMatch(/<(div|p|ul|li)[\s>]/);
  });
});
