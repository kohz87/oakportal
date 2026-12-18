import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// A form that hands React its action (action={formAction}) is cleared by React after every save, wrong or right, and the
// browser shows its own pop-ups. These forms submit through useKeptForm instead, which keeps what was typed, turns the
// browser's checks off and moves focus to the first field with a message.
const FORMS = [
  "src/app/(staff)/companies/_components/CompanyForm.tsx",
  "src/app/(staff)/companies/_components/CompanyEditForm.tsx",
  "src/app/(staff)/companies/[id]/_components/AddShareholderForm.tsx",
  "src/app/(staff)/contacts/_components/ContactForm.tsx",
  "src/app/(staff)/contacts/_components/AddContactDetailForm.tsx",
  "src/app/(staff)/pipelines/[id]/_components/StageForm.tsx",
  "src/app/(staff)/services/_components/AssignServiceForm.tsx",
  "src/app/(staff)/money/coa/_components/AccountForm.tsx",
  "src/app/(staff)/money/fx/_components/ManualRateForm.tsx",
  "src/app/(staff)/companies/[id]/_components/NewAgreementForm.tsx",
  "src/app/(staff)/tasks/[id]/_components/CompleteStageForm.tsx",
  "src/app/(staff)/communication/_components/LogCommunicationForm.tsx",
  "src/app/(staff)/documents/forms/[id]/builder/_components/AddFieldForm.tsx",
];

describe("forms that keep what was typed after an error", () => {
  it.each(FORMS)("%s submits through useKeptForm", (path) => {
    const source = readFileSync(path, "utf8");
    expect(source).toContain("useKeptForm");
    expect(source).toContain("{...formProps}");
    expect(source).toMatch(/FormSummary|formSummaryTop/);
    expect(source).not.toMatch(/action=\{formAction\}/);
    expect(source).toContain("disabled={blocked");
    expect(source).not.toMatch(/useActionState/);
  });

  it("the terminate dialog keeps the typed reason after a refusal", () => {
    const source = readFileSync("src/app/(staff)/money/agreements/[id]/_components/TerminateAgreementForm.tsx", "utf8");
    expect(source).toContain("useKeptForm");
    expect(source).toContain("{...formProps}");
    expect(source).toContain("<FormSummary");
    expect(source).not.toMatch(/useActionState|action=\{formAction\}/);
  });

  it("the shared hook sends the form by hand, with no browser checks", () => {
    const hook = readFileSync("src/app/(staff)/_shared/use-kept-form.ts", "utf8");
    expect(hook).toContain("noValidate: true");
    expect(hook).toContain('method: "post"');
    expect(hook).toContain("claimSubmit(saving)");
    expect(hook).toContain("event.preventDefault()");
    expect(hook).toContain("startTransition(() => dispatch(data))");
  });

  it("the company year end select is rebuilt from the typed values after an error", () => {
    const card = readFileSync("src/app/(staff)/companies/_components/CompanyFormComplianceCard.tsx", "utf8");
    expect(card).toMatch(/<CompanyFormFyeField key=\{values\.fye/);
    const editCard = readFileSync("src/app/(staff)/companies/_components/CompanyEditComplianceCard.tsx", "utf8");
    expect(editCard).toMatch(/<CompanyFormFyeField\s+key=\{values\.fye/);
  });
});
